const call = async (method, path, body) => {
  const r = await fetch('/api' + path, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Something went wrong');
  return data;
};

export const api = {
  get: (p) => call('GET', p),
  post: (p, b) => call('POST', p, b),
};