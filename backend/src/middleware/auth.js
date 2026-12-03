import { config } from '../config.js';
import { HttpError } from './error.js';
import { ensureProfile } from '../services/profile.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// No accounts: a learner is a random ID the browser generates and keeps (frontend/src/device.js).
const read = (req) => {
  const id = req.headers['x-device-id'];
  return typeof id === 'string' && UUID.test(id) ? { id: id.toLowerCase() } : null;
};

// Caps how many brand-new learners one network can create per hour.
const made = new Map();
const mayCreate = (ip) => {
  const now = Date.now();
  if (made.size > 5000) for (const [k, v] of made) if (v.reset < now) made.delete(k);
  const e = made.get(ip);
  if (!e || e.reset < now) { made.set(ip, { n: 1, reset: now + 3_600_000 }); return true; }
  return ++e.n <= config.newLearnersPerHour;
};

export const optionalAuth = (req, res, next) => { req.user = read(req); next(); };

const requireAuth = (req, res, next) => {
  req.user = read(req);
  return req.user ? next() : res.status(401).json({ error: 'Missing device id' });
};

const withProfile = async (req, res, next) => {
  req.profile = await ensureProfile(req.user.id, req.headers['x-timezone'], () => {
    if (!mayCreate(req.ip)) throw new HttpError(429, 'Too many new learners from this network. Try again in an hour.');
  });
  next();
};

// Use as: router.get('/x', ...requireUser, handler)
export const requireUser = [requireAuth, withProfile];