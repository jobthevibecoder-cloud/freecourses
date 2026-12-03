import fs from 'node:fs';
import { pool } from '../src/db.js';

const dir = new URL('../db/migrations/', import.meta.url);
await pool.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
const done = new Set((await pool.query('select name from schema_migrations')).rows.map((r) => r.name));

for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(f)) continue;
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(fs.readFileSync(new URL(f, dir), 'utf8'));
    await c.query('insert into schema_migrations (name) values ($1)', [f]);
    await c.query('commit');
    console.log('applied', f);
  } catch (e) {
    await c.query('rollback');
    console.error(`Migration ${f} failed: ${e.message}`);
    if (/neon_auth/.test(e.message)) console.error('Enable Auth in the Neon Console first (Auth > Enable Auth).');
    process.exitCode = 1;
    break;
  } finally {
    c.release();
  }
}
await pool.end();