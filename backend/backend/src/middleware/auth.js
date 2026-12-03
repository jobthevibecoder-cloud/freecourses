import { createRemoteJWKSet, jwtVerify } from 'jose';
import { config } from '../config.js';
import { ensureProfile } from '../services/profile.js';

// Neon Auth signs JWTs; we verify them against its public JWKS (keys are cached).
const jwks = createRemoteJWKSet(new URL(`${config.authUrl}/.well-known/jwks.json`));
const issuer = new URL(config.authUrl).origin;

const verify = async (req) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  try {
    const { payload } = await jwtVerify(h.slice(7), jwks, { issuer });
    return payload.sub ? { id: payload.sub } : null;
  } catch {
    return null;
  }
};

export const optionalAuth = async (req, res, next) => {
  req.user = await verify(req);
  next();
};

const requireAuth = async (req, res, next) => {
  req.user = await verify(req);
  return req.user ? next() : res.status(401).json({ error: 'Please log in' });
};

const withProfile = async (req, res, next) => {
  req.profile = await ensureProfile(req.user.id, req.headers['x-timezone']);
  return req.profile ? next() : res.status(401).json({ error: 'Account not found' });
};

// Use as: router.get('/x', ...requireUser, handler)
export const requireUser = [requireAuth, withProfile];