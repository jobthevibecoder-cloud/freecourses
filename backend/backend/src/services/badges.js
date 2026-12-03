// To add a badge: insert a row in `badges` and add a rule here under the same code.
const RULES = {
  'first-lesson': (s) => s.lessons >= 1,
  'lessons-10': (s) => s.lessons >= 10,
  'lessons-50': (s) => s.lessons >= 50,
  'lessons-100': (s) => s.lessons >= 100,
  'streak-3': (s) => s.streak >= 3,
  'streak-7': (s) => s.streak >= 7,
  'streak-30': (s) => s.streak >= 30,
  'streak-100': (s) => s.streak >= 100,
  'first-certificate': (s) => s.certs >= 1,
  'courses-3': (s) => s.certs >= 3,
  'courses-10': (s) => s.certs >= 10,
  'night-owl': (s) => s.hour < 5,
  'early-bird': (s) => s.hour >= 5 && s.hour < 8,
  'xp-1000': (s) => s.xp >= 1000,
};

export async function checkBadges(c, userId, tz, streak) {
  const { rows: [s] } = await c.query(
    `select (select count(*)::int from progress where user_id = $1) as lessons,
            (select count(*)::int from certificates where user_id = $1) as certs,
            (select total_xp from profiles where user_id = $1) as xp,
            extract(hour from now() at time zone $2)::int as hour`,
    [userId, tz]
  );
  const earned = Object.entries(RULES).filter(([, test]) => test({ ...s, streak })).map(([code]) => code);
  if (!earned.length) return [];
  const { rows } = await c.query(
    `with ins as (
       insert into user_badges (user_id, code)
       select $1::uuid, b.code from badges b where b.code = any($2::text[])
       on conflict do nothing returning code
     ) select b.code, b.name, b.icon from ins join badges b using (code)`,
    [userId, earned]
  );
  return rows;
}