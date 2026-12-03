import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError } from '../middleware/error.js';
import { optionalAuth } from '../middleware/auth.js';
import { levelInfo } from '../services/xp.js';
import { cached } from '../utils/cache.js';

const r = Router();

const boards = {
  week: () => query(
    `select p.username, p.total_xp, w.xp
     from (select user_id, sum(xp)::int as xp from xp_events
           where created_at >= date_trunc('week', now()) group by user_id) w
     join profiles p on p.user_id = w.user_id
     where p.is_public order by w.xp desc, p.username limit 50`),
  all: () => query(
    `select username, total_xp, total_xp as xp from profiles
     where is_public and total_xp > 0 order by total_xp desc, username limit 50`),
};

const myRank = async (period, id) => {
  const { rows: [m] } = period === 'week'
    ? await query(
        `with w as (select user_id, sum(xp)::int as xp from xp_events
                    where created_at >= date_trunc('week', now()) group by user_id),
              mine as (select coalesce((select xp from w where user_id = $1), 0) as xp)
         select mine.xp, (select count(*)::int + 1 from w join profiles p using (user_id)
                          where p.is_public and w.xp > mine.xp) as rank from mine`, [id])
    : await query(
        `select total_xp as xp, (select count(*)::int + 1 from profiles
                                 where is_public and total_xp > me.total_xp) as rank
         from profiles me where user_id = $1`, [id]);
  return m && m.xp > 0 ? { xp: m.xp, rank: m.rank } : { xp: 0, rank: null };
};

r.get('/leaderboard', optionalAuth, async (req, res) => {
  const period = z.enum(['week', 'all']).default('week').parse(req.query.period);
  const rows = await cached(`lb:${period}`, 30_000, async () => (await boards[period]()).rows);
  const board = rows.map((p, i) => ({ rank: i + 1, username: p.username, xp: p.xp, level: levelInfo(p.total_xp).level }));
  res.json({ board, me: req.user ? await myRank(period, req.user.id) : null });
});

r.get('/u/:username', async (req, res) => {
  const username = z.string().max(24).parse(req.params.username).toLowerCase();
  const { rows: [p] } = await query(
    'select user_id, username, bio, total_xp, created_at from profiles where username = $1 and is_public', [username]);
  if (!p) throw new HttpError(404, 'Profile not found');
  const [streak, badges, certs] = await Promise.all([
    query('select longest_days from streaks where user_id = $1', [p.user_id]),
    query(`select b.code, b.name, b.icon from user_badges ub join badges b on b.code = ub.code
           where ub.user_id = $1 order by ub.earned_at`, [p.user_id]),
    query(`select ce.id, c.title, ce.issued_at from certificates ce join courses c on c.id = ce.course_id
           where ce.user_id = $1 order by ce.issued_at desc`, [p.user_id]),
  ]);
  res.json({
    username: p.username, bio: p.bio, joined: p.created_at,
    level: levelInfo(p.total_xp), longestStreak: streak.rows[0]?.longest_days ?? 0,
    badges: badges.rows, certificates: certs.rows,
  });
});

export default r;