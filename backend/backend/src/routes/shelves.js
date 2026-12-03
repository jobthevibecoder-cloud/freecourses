import { Router } from 'express';
import { query } from '../db.js';
import { cached } from '../utils/cache.js';
import { HttpError } from '../middleware/error.js';

const r = Router();
const COLS = 'slug, title, tag, level, thumbnail, channel_title, lesson_count, duration_sec';

r.get('/', async (req, res) => {
  res.json(await cached('shelves', 60_000, async () => {
    const [shelves, courses, quick] = await Promise.all([
      query('select slug, title, emoji, blurb, warning from shelves order by sort_order'),
      query(`select * from (
               select ${COLS}, row_number() over (partition by tag order by sort_order, title) as rn
               from courses where lesson_count > 0
             ) t where rn <= 12 order by tag, rn`),
      query(`select ${COLS} from courses
             where lesson_count >= 3 and duration_sec between 1800 and 10800
             order by duration_sec limit 12`),
    ]);
    const by = {};
    for (const c of courses.rows) (by[c.tag] ??= []).push(c);
    const rows = shelves.rows.map((s) => ({ ...s, courses: by[s.slug] ?? [] })).filter((s) => s.courses.length);
    const win = { slug: 'quick-wins', title: 'Quick wins', emoji: '⚡', blurb: 'Short enough to finish in one sitting.', courses: quick.rows };
    return win.courses.length ? [win, ...rows] : rows;
  }));
});

r.get('/:slug', async (req, res) => {
  const { rows: [shelf] } = await query('select slug, title, emoji, blurb, warning from shelves where slug = $1', [req.params.slug]);
  if (!shelf) throw new HttpError(404, 'Shelf not found');
  const { rows } = await query(
    `select ${COLS} from courses where tag = $1 and lesson_count > 0 order by sort_order, title limit 100`,
    [shelf.slug]
  );
  res.json({ shelf, courses: rows });
});

export default r;