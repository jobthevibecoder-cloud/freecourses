import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { requireAuth } from '../middleware/auth.js';
import { touchStreak } from '../services/streak.js';

const r = Router();
const uuid = z.string().uuid();

r.post('/lessons/:id/complete', requireAuth, async (req, res) => {
  const lessonId = uuid.parse(req.params.id);
  const userId = req.user.id;
  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows: [lesson] } = await client.query('select course_id from lessons where id = $1', [lessonId]);
    if (!lesson) throw new HttpError(404, 'Lesson not found');

    const ins = await client.query(
      'insert into progress (user_id, lesson_id) values ($1, $2) on conflict do nothing',
      [userId, lessonId]
    );
    let streak = null;
    let certificateId = null;
    if (ins.rowCount) {
      streak = await touchStreak(client, userId);
      const { rows: [c] } = await client.query(
        `select (select count(*) from progress p join lessons x on x.id = p.lesson_id
                 where p.user_id = $1 and x.course_id = $2) >= (select lesson_count from courses where id = $2) as finished`,
        [userId, lesson.course_id]
      );
      if (c.finished) {
        const { rows: [cert] } = await client.query(
          `insert into certificates (user_id, course_id) values ($1, $2)
           on conflict (user_id, course_id) do update set user_id = excluded.user_id returning id`,
          [userId, lesson.course_id]
        );
        certificateId = cert.id;
      }
    }
    await client.query('commit');
    res.json({ streak, certificateId });
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
});

r.get('/me/dashboard', requireAuth, async (req, res) => {
  const id = req.user.id;
  const [streak, active, certificates] = await Promise.all([
    query(
      `select case when last_active >= current_date - 1 then current_days else 0 end as current, longest_days as longest
       from streaks where user_id = $1`, [id]),
    query(
      `select c.slug, c.title, c.lesson_count, count(*)::int as done
       from progress p join lessons l on l.id = p.lesson_id join courses c on c.id = l.course_id
       where p.user_id = $1 group by c.id order by max(p.completed_at) desc limit 12`, [id]),
    query(
      `select ce.id, c.title, c.slug, ce.issued_at
       from certificates ce join courses c on c.id = ce.course_id
       where ce.user_id = $1 order by ce.issued_at desc`, [id]),
  ]);
  res.json({ streak: streak.rows[0] ?? { current: 0, longest: 0 }, active: active.rows, certificates: certificates.rows });
});

r.get('/certificates/:id', async (req, res) => {
  const { rows: [c] } = await query(
    `select ce.id, u.name, c.title as course, ce.issued_at
     from certificates ce join users u on u.id = ce.user_id join courses c on c.id = ce.course_id
     where ce.id = $1`, [uuid.parse(req.params.id)]
  );
  if (!c) throw new HttpError(404, 'Certificate not found');
  res.json(c);
});

export default r;