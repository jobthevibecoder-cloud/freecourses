import jwt from 'jsonwebtoken';
import { config } from '../config.js';

const read = (req) => {
  try { return jwt.verify(req.cookies.token, config.jwtSecret); } catch { return null; }
};

export const requireAuth = (req, res, next) => {
  req.user = read(req);
  return req.user ? next() : res.status(401).json({ error: 'Please log in' });
};

export const optionalAuth = (req, res, next) => {
  req.user = read(req);
  next();
};