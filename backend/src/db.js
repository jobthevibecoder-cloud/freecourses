import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.dbUrl, max: 10, idleTimeoutMillis: 30000 });
export const query = (text, params) => pool.query(text, params);