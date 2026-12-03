export const COURSE_BONUS = 100;

// 5 XP base, +1 per 2 minutes of video, capped at 30.
export const lessonXp = (sec) => Math.min(30, 5 + Math.round(sec / 120));

// Level n starts at 50 * (n-1)^2 XP.
export const levelInfo = (xp) => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  return { level, xp, floor: 50 * (level - 1) ** 2, next: 50 * level ** 2 };
};

// Idempotent: the unique (user, kind, ref) key means a lesson or course can only ever pay out once.
export async function award(c, userId, kind, ref, xp) {
  if (xp <= 0) return 0;
  const r = await c.query(
    'insert into xp_events (user_id, kind, ref, xp) values ($1, $2, $3, $4) on conflict do nothing',
    [userId, kind, ref, xp]
  );
  if (!r.rowCount) return 0;
  await c.query('update profiles set total_xp = total_xp + $2 where user_id = $1', [userId, xp]);
  return xp;
}