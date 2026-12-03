// Days follow the learner's own timezone. Missing exactly one day burns a freeze if they have one.
export async function touchStreak(c, userId, tz) {
  const { rows: [s] } = await c.query(
    `select current_days, longest_days, freezes, (now() at time zone $2)::date - last_active as gap
     from streaks where user_id = $1 for update`,
    [userId, tz]
  );
  let cur = 1;
  let freezes = s?.freezes ?? 0;
  let extended = true;
  if (s) {
    if (s.gap <= 0) { cur = s.current_days; extended = false; }
    else if (s.gap === 1) cur = s.current_days + 1;
    else if (s.gap === 2 && freezes > 0) { cur = s.current_days + 1; freezes -= 1; }
  }
  const longest = Math.max(s?.longest_days ?? 0, cur);
  await c.query(
    `insert into streaks (user_id, current_days, longest_days, freezes, last_active)
     values ($1, $2, $3, $4, (now() at time zone $5)::date)
     on conflict (user_id) do update set current_days = excluded.current_days,
       longest_days = excluded.longest_days, freezes = excluded.freezes, last_active = excluded.last_active`,
    [userId, cur, longest, freezes, tz]
  );
  return { current: cur, longest, freezes, extended };
}

export const addFreeze = (c, userId) =>
  c.query('update streaks set freezes = least(freezes + 1, 2) where user_id = $1', [userId]);