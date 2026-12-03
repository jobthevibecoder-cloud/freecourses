import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { errorHandler } from './middleware/error.js';
import auth from './routes/auth.js';
import courses from './routes/courses.js';
import progress from './routes/progress.js';

const limiter = (limit) => rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false });

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.get('/health', (_, res) => res.json({ ok: true }));
app.use('/api', limiter(300));
app.use('/api/auth', limiter(30), auth);
app.use('/api/courses', courses);
app.use('/api', progress);
app.use((_, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

export default app;