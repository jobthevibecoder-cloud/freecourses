import { authClient } from './neon.js';

const BASE = import.meta.env.VITE_API_URL || '/api';
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

async function call(method, path, body, auth = true) {
  const headers = { 'Content-Type': 'application/json', 'X-Timezone': tz };
  if (auth) {
    try {
      const { data } = await authClient.getSession();
      if (data?.session?.token) headers.Authorization = `Bearer ${data.session.token}`;
    } catch { /* signed out */ }
  }
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { status: r.status });
  return data;
}

export const api = {
  get: (p, auth) => call('GET', p, undefined, auth),
  post: (p, b) => call('POST', p, b),
  patch: (p, b) => call('PATCH', p, b),
};