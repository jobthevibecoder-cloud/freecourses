// One atomic upsert: same day = unchanged, consecutive day = +1, gap = reset to 1.
// Days are UTC (server date). Switch to per-user timezones later if needed.
const NEXT = `case when streaks.last_active = current_date then streaks.current_days
                   when streaks.last_active = current_date - 1 then streaks.current_days + 1
                   else 1 end`;

export async function touchStreak(client, userId) {
  const { rows } = await client.query(
    `insert into streaks (user_id, current_days, longest_days, last_active)
     values ($1, 1, 1, current_date)
     on conflict (user_id) do update set
       current_days = ${NEXT},
       longest_days = greatest(streaks.longest_days, ${NEXT}),
       last_active = current_date
     returning current_days as current, longest_days as longest`,
    [userId]
  );
  return rows[0];
}