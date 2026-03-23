// In-memory cache with TTL — server-side only

const store = new Map();

export function getCached(key) {
  const e = store.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { store.delete(key); return null; }
  return e.val;
}

export function setCached(key, val, ttlSeconds = 300) {
  store.set(key, { val, exp: Date.now() + ttlSeconds * 1000 });
  if (store.size > 1000) {
    // Evict oldest 100 entries
    const keys = [...store.keys()].slice(0, 100);
    keys.forEach(k => store.delete(k));
  }
}
