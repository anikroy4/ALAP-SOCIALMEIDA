/**
 * Lightweight bounded in-memory TTL cache for hot aggregate endpoints
 * (stats, trending hashtags, categories). Drop-in replaceable with Redis
 * when scaling horizontally across multiple Node instances.
 */
const store = new Map();
const MAX_ENTRIES = 500;

export function getCache(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

export function setCache(key, value, ttlMs = 30000) {
  if (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function invalidateCache(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

export async function cached(key, ttlMs, loader) {
  const hit = getCache(key);
  if (hit !== undefined) return hit;
  const value = await loader();
  return setCache(key, value, ttlMs);
}
