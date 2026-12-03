import { randomInt } from 'node:crypto';
import { query } from '../db.js';

const COLS = 'user_id, username, display_name, bio, is_public, tz, total_xp';
const ADJ = ['curious', 'brave', 'sunny', 'swift', 'calm', 'clever', 'bold', 'gentle', 'lucky', 'bright', 'quiet', 'witty'];
const ANI = ['otter', 'fox', 'owl', 'panda', 'heron', 'gecko', 'lynx', 'robin', 'koala', 'zebra', 'falcon', 'tortoise'];
const pick = (a) => a[randomInt(a.length)];

export const validTz = (tz) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
};

// First visit creates the learner and a friendly generated username like "curious-otter-4821".
export async function ensureProfile(id, tzHeader, beforeCreate = () => {}) {
  const found = await query(`select ${COLS} from profiles where user_id = $1`, [id]);
  if (found.rows[0]) return found.rows[0];

  beforeCreate();
  const tz = tzHeader && validTz(tzHeader) ? tzHeader : 'UTC';
  await query('insert into learners (id) values ($1) on conflict do nothing', [id]);

  for (let i = 0; i < 8; i++) {
    try {
      const { rows } = await query(
        `insert into profiles (user_id, username, tz) values ($1, $2, $3)
         on conflict (user_id) do nothing returning ${COLS}`,
        [id, `${pick(ADJ)}-${pick(ANI)}-${randomInt(1000, 10000)}`, tz]
      );
      if (rows[0]) return rows[0];
      return (await query(`select ${COLS} from profiles where user_id = $1`, [id])).rows[0];
    } catch (e) {
      if (e.code !== '23505') throw e; // username clash, try another
    }
  }
  throw new Error('Could not allocate a username');
}