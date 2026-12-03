import { randomBytes } from 'node:crypto';
import { query } from '../db.js';

const COLS = 'user_id, username, bio, is_public, tz, total_xp';

export const validTz = (tz) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 16);

// Profiles are created lazily on a user's first API call. Username is generated, not their real name.
export async function ensureProfile(userId, tzHeader) {
  const found = await query(`select ${COLS} from profiles where user_id = $1`, [userId]);
  if (found.rows[0]) return found.rows[0];

  const { rows: [u] } = await query('select name, email from neon_auth."user" where id = $1', [userId]);
  if (!u) return null;
  const base = slug(u.name || '') || slug(u.email.split('@')[0]) || 'learner';
  const tz = tzHeader && validTz(tzHeader) ? tzHeader : 'UTC';

  for (let i = 0; i < 5; i++) {
    try {
      const { rows } = await query(
        `insert into profiles (user_id, username, tz) values ($1, $2, $3)
         on conflict (user_id) do nothing returning ${COLS}`,
        [userId, `${base}-${randomBytes(2).toString('hex')}`, tz]
      );
      if (rows[0]) return rows[0];
      return (await query(`select ${COLS} from profiles where user_id = $1`, [userId])).rows[0];
    } catch (e) {
      if (e.code !== '23505') throw e; // username clash, retry with a new suffix
    }
  }
  throw new Error('Could not allocate a username');
}