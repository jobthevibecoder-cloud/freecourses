import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { optionalAuth } from '../middleware/auth.js';

const r = Router();

r.get('/', async (req, res) => {
  const q = z.string().trim().min(2).max(60).optional().parse(req.query.q);
  const like = q ? `%${q.replace(/[\\%_]/g, '\\$&')}%` : null;
  const { rows } = await query(
    `select slug, title, tag, level, thumbnail, channel_title, lesson_count, duration_sec
     from courses where lesson_count > 0 and ($1::text is null or title ilike $1)
     order by sort_order, title limit 40`,
    [like]
  );
  res.json(rows);
});

r.get('/:slug', optionalAuth, async (req, res) => {
  const { rows: [course] } = await query(
    'select id, slug, title, description, tag, level, channel_title, lesson_count, duration_sec from courses where slug = $1',
    [req.params.slug]
  );
  if (!course) throw new HttpError(404, 'Course not found');
  const { rows: lessons } = await query(
    `select l.id, l.position, l.title, l.youtube_video_id, l.duration_sec, (p.lesson_id is not null) as done
     from lessons l left join progress p on p.lesson_id = l.id and p.user_id = $2
     where l.course_id = $1 order by l.position`,
    [course.id, req.user?.id ?? null]
  );
  res.json({ course, lessons });
});

export default r;