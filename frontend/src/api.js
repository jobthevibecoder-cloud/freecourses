import { deviceId } from './device.js';

const BASE = import.meta.env.VITE_API_URL || '/api';
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

async function call(method, path, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Device-Id': deviceId(), 'X-Timezone': tz },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { status: r.status });
  return data;
}

export const api = {
  get: (p) => call('GET', p),
  post: (p, b) => call('POST', p, b),
  patch: (p, b) => call('PATCH', p, b),
};