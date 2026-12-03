import fs from 'node:fs';
import { pool } from '../src/db.js';

const KEY = process.env.YOUTUBE_API_KEY;
if (!KEY) throw new Error('Set YOUTUBE_API_KEY in backend/.env');

const CATALOG = new URL('../seeds/catalog.json', import.meta.url);
const SEARCH_BUDGET = 8000;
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
const videoId = (s) => {
  try {
    const u = new URL(s);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1, 12) || null;
    if (u.searchParams.get('v')) return u.searchParams.get('v');
    return /\/(?:embed|shorts|live)\/([\w-]{11})/.exec(u.pathname)?.[1] ?? null;
  } catch {
    return /^[\w-]{11}$/.test(s) ? s : null;
  }
};
const listId = (s) => {
  try { return new URL(s).searchParams.get('list'); } catch { return /^[\w-]{10,}$/.test(s) ? s : null; }
};
const save = () => fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));

const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));

// 1. Resolve entries to playlist IDs. Only plain queries cost quota (100 units), and the result is cached.
for (const c of catalog) {
  if (c.playlistUrl && !c.playlistId) c.playlistId = listId(c.playlistUrl);
  if (!c.playlistId && !c.videoUrls && c.query) {
    if (units + 100 > SEARCH_BUDGET) { console.warn('Search budget reached; run seed again tomorrow'); break; }
    try {
      const d = await yt('search', 100, { part: 'snippet', type: 'playlist', q: c.query, maxResults: 1 });
      c.playlistId = d.items?.[0]?.id?.playlistId;
      console.log(`resolved "${c.query}" -> ${c.playlistId}  (review this pick!)`);
      save();
    } catch (e) { console.warn(`search failed for ${c.slug}: ${e.message.slice(0, 120)}`); }
  }
}
save();

// 2. Playlist metadata, 50 per request (1 unit).
const meta = {};
const playlistIds = [...new Set(catalog.map((c) => c.playlistId).filter(Boolean))];
for (const ids of chunk(playlistIds, 50)) {
  const d = await yt('playlists', 1, { part: 'snippet', id: ids.join(','), maxResults: 50 });
  for (const p of d.items) meta[p.id] = p.snippet;
}

// 3. Collect videos, fetch details in batches of 50 (1 unit), upsert one course at a time.
const claimed = new Map(); // playlistId -> slug
for (const c of catalog) {
  try {
    if (c.playlistId) {
      if (claimed.has(c.playlistId)) { console.warn(`skip ${c.slug}: same playlist as ${claimed.get(c.playlistId)}. Set a different playlistUrl`); continue; }
      claimed.set(c.playlistId, c.slug);
    }

    let ids = [];
    if (c.videoUrls) {
      if (!c.title) { console.warn(`skip ${c.slug}: videoUrls courses need a title`); continue; }
      ids = c.videoUrls.map(videoId).filter(Boolean);
    } else if (c.playlistId && meta[c.playlistId]) {
      let pageToken;
      do {
        const d = await yt('playlistItems', 1, { part: 'snippet', playlistId: c.playlistId, maxResults: 50, ...(pageToken && { pageToken }) });
        ids.push(...d.items.map((i) => i.snippet.resourceId.videoId));
        pageToken = d.nextPageToken;
      } while (pageToken);
    } else {
      console.warn(`skip ${c.slug}: no valid playlist or videos`);
      continue;
    }
    ids = [...new Set(ids)]; // playlists can repeat a video; the upsert cannot take duplicates

    const info = {};
    for (const batch of chunk(ids, 50)) {
      const d = await yt('videos', 1, { part: 'snippet,contentDetails,status', id: batch.join(',') });
      for (const v of d.items) {
        if (v.status.embeddable) {
          info[v.id] = { title: v.snippet.title, dur: secs(v.contentDetails.duration), thumb: v.snippet.thumbnails?.medium?.url, channel: v.snippet.channelTitle };
        }
      }
    }
    const lessons = ids.filter((id) => info[id]);
    if (!lessons.length) { console.warn(`skip ${c.slug}: no embeddable videos`); continue; }

    const m = meta[c.playlistId] ?? {};
    const first = info[lessons[0]];
    const title = c.title ?? m.title;
    const description = (c.description ?? m.description ?? '').slice(0, 500);
    const thumbnail = m.thumbnails?.medium?.url ?? first.thumb;
    const channel = m.channelTitle ?? first.channel;

    const client = await pool.connect();
    try {
      await client.query('begin');
      const { rows: [course] } = await client.query(
        `insert into courses (slug, title, description, tag, level, thumbnail, channel_title, youtube_playlist_id)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (slug) do update set title = excluded.title, description = excluded.description,
           tag = excluded.tag, level = excluded.level, thumbnail = excluded.thumbnail,
           channel_title = excluded.channel_title, youtube_playlist_id = excluded.youtube_playlist_id
         returning id`,
        [c.slug, title, description, c.tag, c.level ?? 'beginner', thumbnail, channel, c.playlistId ?? null]
      );
      await client.query('delete from lessons where course_id = $1 and youtube_video_id <> all($2::text[])', [course.id, lessons]);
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
  } catch (e) {
    console.warn(`FAILED ${c.slug}: ${e.message.slice(0, 160)}`);
  }
}

console.log(`Done. YouTube quota used this run: ~${units} / 10000 units`);
await pool.end();