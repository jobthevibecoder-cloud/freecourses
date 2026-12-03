import fs from 'node:fs';
import { pool } from '../src/db.js';

const KEY = process.env.YOUTUBE_API_KEY;
if (!KEY) throw new Error('Set YOUTUBE_API_KEY in backend/.env');

const FORCE = process.argv.includes('--force'); // re-fetch even recently seeded courses
const MAX_SEARCHES = 80; // each search costs 100 quota units
const CATALOG = new URL('../seeds/catalog.json', import.meta.url);
const SHELVES = new URL('../seeds/shelves.json', import.meta.url);
let units = 0;
let searches = 0;

class QuotaError extends Error {}

const yt = async (path, cost, params) => {
  const u = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  u.search = new URLSearchParams({ ...params, key: KEY });
  const r = await fetch(u);
  if (!r.ok) {
    const body = await r.text();
    if (r.status === 403 && /quota/i.test(body)) throw new QuotaError('quota');
    throw new Error(`YouTube ${r.status}: ${body.slice(0, 200)}`);
  }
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

const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
const position = new Map(catalog.map((c, i) => [c, i]));
const save = () => fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));

// 0. Shelves (free, no quota). File order = display order.
for (const [i, s] of JSON.parse(fs.readFileSync(SHELVES, 'utf8')).entries()) {
  await pool.query(
    `insert into shelves (slug, title, emoji, blurb, warning, sort_order) values ($1, $2, $3, $4, $5, $6)
     on conflict (slug) do update set title = excluded.title, emoji = excluded.emoji,
       blurb = excluded.blurb, warning = excluded.warning, sort_order = excluded.sort_order`,
    [s.slug, s.title, s.emoji, s.blurb ?? null, s.warning ?? null, i]
  );
}

// Courses seeded in the last 7 days are skipped, which saves quota and still meets YouTube's 30-day refresh rule.
const { rows: freshRows } = await pool.query(
  `select slug from courses where lesson_count > 0 and seeded_at > now() - interval '7 days'`
);
const fresh = new Set(freshRows.map((r) => r.slug));

async function seedCourse(c) {
  let ids = [];
  let meta = {};
  if (c.videoUrls) {
    if (!c.title) return console.warn(`skip ${c.slug}: videoUrls courses need a title`);
    ids = c.videoUrls.map(videoId).filter(Boolean);
  } else {
    const d = await yt('playlists', 1, { part: 'snippet', id: c.playlistId });
    meta = d.items?.[0]?.snippet;
    if (!meta) return console.warn(`skip ${c.slug}: playlist not found or private`);
    let pageToken;
    do {
      const p = await yt('playlistItems', 1, { part: 'snippet', playlistId: c.playlistId, maxResults: 50, ...(pageToken && { pageToken }) });
      ids.push(...p.items.map((i) => i.snippet.resourceId.videoId));
      pageToken = p.nextPageToken;
    } while (pageToken);
  }
  ids = [...new Set(ids)]; // playlists can repeat a video, and the upsert cannot take duplicates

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
  if (!lessons.length) return console.warn(`skip ${c.slug}: no embeddable videos`);

  const first = info[lessons[0]];
  const title = c.title ?? meta.title;
  const description = (c.description ?? meta.description ?? '').slice(0, 500);
  const thumbnail = meta.thumbnails?.medium?.url ?? first.thumb;
  const channel = meta.channelTitle ?? first.channel;
  const total = lessons.reduce((n, id) => n + info[id].dur, 0);

  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows: [course] } = await client.query(
      `insert into courses (slug, title, description, tag, level, thumbnail, channel_title, youtube_playlist_id, duration_sec, sort_order, seeded_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
       on conflict (slug) do update set title = excluded.title, description = excluded.description,
         tag = excluded.tag, level = excluded.level, thumbnail = excluded.thumbnail,
         channel_title = excluded.channel_title, youtube_playlist_id = excluded.youtube_playlist_id,
         duration_sec = excluded.duration_sec, sort_order = excluded.sort_order, seeded_at = now()
       returning id`,
      [c.slug, title, description, c.tag, c.level ?? 'beginner', thumbnail, channel, c.playlistId ?? null, total, position.get(c)]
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
}

// Already-resolved entries go first (cheap), unresolved ones (100 units to search) last.
const resolved = (c) => c.playlistId || c.playlistUrl || c.videoUrls;
const queue = [...catalog.filter(resolved), ...catalog.filter((c) => !resolved(c))];
const claimed = new Map();

for (const c of queue) {
  try {
    if (c.playlistUrl && !c.playlistId) c.playlistId = listId(c.playlistUrl);
    if (!c.playlistId && !c.videoUrls) {
      if (!c.query) { console.warn(`skip ${c.slug}: no query, playlistUrl or videoUrls`); continue; }
      if (searches >= MAX_SEARCHES) { console.warn(`later ${c.slug}: search limit for this run reached`); continue; }
      searches++;
      const d = await yt('search', 100, { part: 'snippet', type: 'playlist', q: c.query, maxResults: 1 });
      c.playlistId = d.items?.[0]?.id?.playlistId;
      if (!c.playlistId) { console.warn(`skip ${c.slug}: search found nothing`); continue; }
      console.log(`resolved "${c.query}" -> ${c.playlistId}  (review this pick!)`);
      save();
    }
    if (c.playlistId) {
      if (claimed.has(c.playlistId)) { console.warn(`skip ${c.slug}: same playlist as ${claimed.get(c.playlistId)}. Give it a different playlistUrl`); continue; }
      claimed.set(c.playlistId, c.slug);
    }
    if (!FORCE && fresh.has(c.slug)) { console.log(`fresh ${c.slug}`); continue; }
    await seedCourse(c);
  } catch (e) {
    if (e instanceof QuotaError) {
      console.warn('YouTube quota used up for today. It resets at midnight Pacific time (about 11:00 in Kenya). Run again then; finished courses are skipped.');
      break;
    }
    console.warn(`FAILED ${c.slug}: ${e.message.slice(0, 160)}`);
  }
}

save();
console.log(`Done. Quota used this run: ~${units} units, ${searches} searches.`);
await pool.end();