const store = new Map();

// Tiny in-memory TTL cache for hot, public reads (shelves, leaderboards).
export async function cached(key, ttlMs, fn) {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.val;
  const val = await fn();
  store.set(key, { val, exp: Date.now() + ttlMs });
  if (store.size > 500) for (const [k, v] of store) if (v.exp < Date.now()) store.delete(k);
  return val;
}