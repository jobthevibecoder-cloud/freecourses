import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { pool, query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { requireUser } from '../middleware/auth.js';
import { touchStreak, addFreeze } from '../services/streak.js';
import { award, lessonXp, levelInfo, COURSE_BONUS } from '../services/xp.js';
import { checkBadges } from '../services/badges.js';

const r = Router();
const uuid = z.string().uuid();
// Minimum seconds before a lesson can be marked complete (anti-spam, not anti-everything).
const minWatch = (sec) => Math.min(600, Math.round(sec * config.minWatchRatio));

r.post('/lessons/:id/start', ...requireUser, async (req, res) => {
  const lessonId = uuid.parse(req.params.id);
  const { rows: [l] } = await query('select duration_sec from lessons where id = $1', [lessonId]);
  if (!l) throw new HttpError(404, 'Lesson not found');
  const { rows: [s] } = await query(
    `insert into lesson_starts (user_id, lesson_id) values ($1, $2)
     on conflict (user_id, lesson_id) do update set user_id = excluded.user_id
     returning extract(epoch from now() - started_at)::int as elapsed`,
    [req.user.id, lessonId]
  );
  res.json({ elapsedSec: s.elapsed, minSec: minWatch(l.duration_sec) });
});

r.post('/lessons/:id/complete', ...requireUser, async (req, res) => {
  const lessonId = uuid.parse(req.params.id);
  const userId = req.user.id;
  const { tz } = req.profile;
  const client = await pool.connect();
  try {
    await client.query('begin');

    const { rows: [lesson] } = await client.query('select course_id, duration_sec from lessons where id = $1', [lessonId]);
    if (!lesson) throw new HttpError(404, 'Lesson not found');

    const { rows: [prev] } = await client.query('select 1 as x from progress where user_id = $1 and lesson_id = $2', [userId, lessonId]);
    const { rows: [watch] } = await client.query(
      'select extract(epoch from now() - started_at)::int as elapsed from lesson_starts where user_id = $1 and lesson_id = $2',
      [userId, lessonId]
    );
    const left = minWatch(lesson.duration_sec) - (watch?.elapsed ?? 0);
    if (!prev && left > 0) throw new HttpError(409, `Keep watching, this unlocks in ${left}s`);

    const out = { xp: 0, streak: null, badges: [], certificateId: null };
    const ins = await client.query('insert into progress (user_id, lesson_id) values ($1, $2) on conflict do nothing', [userId, lessonId]);

    if (ins.rowCount) {
      out.streak = await touchStreak(client, userId, tz);

      const { rows: [t] } = await client.query(
        `select coalesce(sum(xp), 0)::int as earned from xp_events
         where user_id = $1 and kind = 'lesson'
           and (created_at at time zone $2)::date = (now() at time zone $2)::date`,
        [userId, tz]
      );
      const room = Math.max(0, config.dailyXpCap - t.earned);
      out.xp += await award(client, userId, 'lesson', lessonId, Math.min(lessonXp(lesson.duration_sec), room));

      const { rows: [c] } = await client.query(
        `select (select count(*) from progress p join lessons x on x.id = p.lesson_id
                 where p.user_id = $1 and x.course_id = $2)
                >= (select lesson_count from courses where id = $2) as finished`,
        [userId, lesson.course_id]
      );
      if (c.finished) {
        const cert = await client.query(
          'insert into certificates (user_id, course_id) values ($1, $2) on conflict do nothing returning id',
          [userId, lesson.course_id]
        );
        if (cert.rowCount) {
          out.certificateId = cert.rows[0].id;
          out.xp += await award(client, userId, 'course', lesson.course_id, COURSE_BONUS);
          await addFreeze(client, userId);
        }
      }
      out.badges = await checkBadges(client, userId, tz, out.streak.current);
    }

    const { rows: [p] } = await client.query('select total_xp from profiles where user_id = $1', [userId]);
    await client.query('commit');
    res.json({ ...out, level: levelInfo(p.total_xp) });
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
});

r.get('/certificates/:id', async (req, res) => {
  const { rows: [c] } = await query(
    `select ce.id, u.name, c.title as course, ce.issued_at
     from certificates ce
     join neon_auth."user" u on u.id = ce.user_id
     join courses c on c.id = ce.course_id
     where ce.id = $1`,
    [uuid.parse(req.params.id)]
  );
  if (!c) throw new HttpError(404, 'Certificate not found');
  res.json(c);
});

export default r;