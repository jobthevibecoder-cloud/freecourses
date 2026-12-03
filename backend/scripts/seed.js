import fs from 'node:fs';
import { pool } from '../src/db.js';

const KEY = process.env.YOUTUBE_API_KEY;
if (!KEY) throw new Error('Set YOUTUBE_API_KEY in backend/.env');

const CATALOG = new URL('../seeds/catalog.json', import.meta.url);
let units = 0;

const yt = async (path, cost, params) => {
  const u = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  u.search = new URLSearchParams({ ...params, key: KEY });
  const r = await fetch(u);
  if (!r.ok) throw new Error(`YouTube ${r.status}: ${await r.text()}`);
  units += cost;
  return r.json();
};
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const secs = (iso) => {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso) || [];
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
};

const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));

// 1. Tags -> playlist IDs. search.list costs 100 units, so we cache the result in catalog.json.
for (const c of catalog.filter((c) => !c.playlistId && c.query)) {
  const d = await yt('search', 100, { part: 'snippet', type: 'playlist', q: c.query, maxResults: 1 });
  c.playlistId = d.items?.[0]?.id?.playlistId;
  console.log(`resolved "${c.query}" -> ${c.playlistId}  (review this pick!)`);
}
fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));

// 2. Playlist metadata, 50 per request (1 unit).
const ready = catalog.filter((c) => c.playlistId);
const meta = {};
for (const ids of chunk(ready.map((c) => c.playlistId), 50)) {
  const d = await yt('playlists', 1, { part: 'snippet', id: ids.join(','), maxResults: 50 });
  for (const p of d.items) meta[p.id] = p.snippet;
}

// 3. Lessons + durations + embeddable check, then idempotent upsert.
for (const c of ready) {
  const m = meta[c.playlistId];
  if (!m) { console.warn(`skip ${c.slug}: playlist not found`); continue; }

  const ids = [];
  let pageToken;
  do {
    const d = await yt('playlistItems', 1, { part: 'snippet', playlistId: c.playlistId, maxResults: 50, ...(pageToken && { pageToken }) });
    ids.push(...d.items.map((i) => i.snippet.resourceId.videoId));
    pageToken = d.nextPageToken;
  } while (pageToken);

  const info = {};
  for (const batch of chunk(ids, 50)) {
    const d = await yt('videos', 1, { part: 'snippet,contentDetails,status', id: batch.join(',') });
    for (const v of d.items) if (v.status.embeddable) info[v.id] = { title: v.snippet.title, dur: secs(v.contentDetails.duration) };
  }
  const lessons = ids.filter((id) => info[id]);

  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows: [course] } = await client.query(
      `insert into courses (slug, title, description, tag, level, thumbnail, channel_title, youtube_playlist_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (slug) do update set title = excluded.title, description = excluded.description,
         thumbnail = excluded.thumbnail, channel_title = excluded.channel_title
       returning id`,
      [c.slug, c.title ?? m.title, m.description?.slice(0, 500), c.tag, c.level ?? 'beginner', m.thumbnails?.medium?.url, m.channelTitle, c.playlistId]
    );
    await client.query(
      `insert into lessons (course_id, position, youtube_video_id, title, duration_sec)
       select $1::uuid, * from unnest($2::int[], $3::text[], $4::text[], $5::int[])
       on conflict (course_id, youtube_video_id) do update set
         position = excluded.position, title = excluded.title, duration_sec = excluded.duration_sec`,
      [course.id, lessons.map((_, i) => i + 1), lessons, lessons.map((id) => info[id].title), lessons.map((id) => info[id].dur)]
    );
    await client.query('update courses set lesson_count = $2 where id = $1', [course.id, lessons.length]);
    await client.query('commit');
    console.log(`seeded ${c.slug}: ${lessons.length} lessons`);
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}

console.log(`Done. YouTube quota used this run: ~${units} / 10000 units`);
await pool.end();