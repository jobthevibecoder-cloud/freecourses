import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { requireUser } from '../middleware/auth.js';
import { levelInfo } from '../services/xp.js';
import { validTz } from '../services/profile.js';

const r = Router();

const patch = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,24}$/, '3 to 24 characters: letters, numbers, - or _').optional(),
  displayName: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(160).optional(),
  isPublic: z.boolean().optional(),
  tz: z.string().max(64).refine(validTz, 'Unknown timezone').optional(),
});

const shape = (p) => ({ username: p.username, displayName: p.display_name, bio: p.bio, isPublic: p.is_public, tz: p.tz });

r.get('/me', ...requireUser, async (req, res) => {
  const id = req.user.id;
  const { tz, total_xp } = req.profile;
  const [s, cont, badges, certs] = await Promise.all([
    query(
      `select current_days, longest_days, freezes, (now() at time zone $2)::date - last_active as gap
       from streaks where user_id = $1`, [id, tz]),
    query(
      `select c.slug, c.title, c.thumbnail, c.lesson_count, c.duration_sec, count(*)::int as done
       from progress p join lessons l on l.id = p.lesson_id join courses c on c.id = l.course_id
       where p.user_id = $1 group by c.id having count(*) < c.lesson_count
       order by max(p.completed_at) desc limit 12`, [id]),
    query(
      `select b.code, b.name, b.description, b.icon, (ub.code is not null) as earned
       from badges b left join user_badges ub on ub.code = b.code and ub.user_id = $1
       order by b.sort_order`, [id]),
    query(
      `select ce.id, c.title, ce.issued_at from certificates ce join courses c on c.id = ce.course_id
       where ce.user_id = $1 order by ce.issued_at desc`, [id]),
  ]);
  const st = s.rows[0];
  const alive = st && (st.gap <= 1 || (st.gap === 2 && st.freezes > 0));
  res.json({
    profile: shape(req.profile),
    level: levelInfo(total_xp),
    streak: {
      current: alive ? st.current_days : 0,
      longest: st?.longest_days ?? 0,
      freezes: st?.freezes ?? 0,
      doneToday: st?.gap === 0,
      atRisk: st?.gap === 1,
    },
    continue: cont.rows,
    badges: badges.rows,
    certificates: certs.rows,
  });
});

r.patch('/me', ...requireUser, async (req, res) => {
  const d = patch.parse(req.body);
  try {
    const { rows: [p] } = await query(
      `update profiles set username = coalesce($2, username), display_name = coalesce($3, display_name),
         bio = coalesce($4, bio), is_public = coalesce($5, is_public), tz = coalesce($6, tz)
       where user_id = $1 returning username, display_name, bio, is_public, tz`,
      [req.user.id, d.username ?? null, d.displayName ?? null, d.bio ?? null, d.isPublic ?? null, d.tz ?? null]
    );
    res.json(shape(p));
  } catch (e) {
    if (e.code === '23505') throw new HttpError(409, 'That username is taken');
    throw e;
  }
});

export default r;