import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../db.js';
import { config } from '../config.js';
import { HttpError } from '../middleware/error.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
const creds = z.object({
  email: z.string().email().max(254).transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(72),
});
const signup = creds.extend({ name: z.string().trim().min(1).max(60) });

const startSession = (res, u) => {
  const token = jwt.sign({ id: u.id }, config.jwtSecret, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: 7 * 864e5 });
  return { id: u.id, name: u.name, email: u.email };
};

r.post('/register', async (req, res) => {
  const d = signup.parse(req.body);
  const hash = await bcrypt.hash(d.password, 12);
  try {
    const { rows: [u] } = await query(
      'insert into users (email, name, password_hash) values ($1, $2, $3) returning id, name, email',
      [d.email, d.name, hash]
    );
    res.status(201).json(startSession(res, u));
  } catch (e) {
    if (e.code === '23505') throw new HttpError(409, 'Email already registered');
    throw e;
  }
});

r.post('/login', async (req, res) => {
  const d = creds.parse(req.body);
  const { rows: [u] } = await query('select * from users where email = $1', [d.email]);
  if (!u || !(await bcrypt.compare(d.password, u.password_hash))) throw new HttpError(401, 'Invalid email or password');
  res.json(startSession(res, u));
});

r.post('/logout', (req, res) => res.clearCookie('token').json({ ok: true }));

r.get('/me', requireAuth, async (req, res) => {
  const { rows: [u] } = await query('select id, name, email from users where id = $1', [req.user.id]);
  if (!u) throw new HttpError(401, 'Please log in');
  res.json(u);
});

export default r;