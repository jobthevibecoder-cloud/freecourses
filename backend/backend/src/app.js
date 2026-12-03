import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { errorHandler } from './middleware/error.js';
import shelves from './routes/shelves.js';
import courses from './routes/courses.js';
import learn from './routes/learn.js';
import me from './routes/me.js';
import community from './routes/community.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '10kb' }));
app.get('/health', (_, res) => res.json({ ok: true }));
// Generous because campuses and cafes share one IP.
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000, standardHeaders: true, legacyHeaders: false }));
app.use('/api/shelves', shelves);
app.use('/api/courses', courses);
app.use('/api', learn);
app.use('/api', me);
app.use('/api', community);
app.use((_, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

export default app;