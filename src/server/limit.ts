import type { Store } from './storage';

/**
 * Limiteur de débit. Le compteur en mémoire bloque les rafales sur une même instance,
 * le compteur persistant survit aux redémarrages (approximatif sur Cloudflare KV).
 */
export function createLimiter() {
  const memory = new Map<string, { count: number; expires: number }>();
  return {
    async take(store: Store, key: string, limit: number, windowSeconds: number) {
      const saved = Number((await store.getText(`limit:${key}`)) ?? 0);
      const now = Date.now();
      if (memory.size > 5000) memory.clear();
      const entry = memory.get(key);
      const live = entry && entry.expires > now ? entry : { count: 0, expires: now + windowSeconds * 1000 };
      live.count = Math.max(live.count, saved) + 1;
      memory.set(key, live);
      if (live.count > limit) return false;
      await store.put(`limit:${key}`, String(live.count), windowSeconds);
      return true;
    },
    async reset(store: Store, key: string) {
      memory.delete(key);
      await store.delete(`limit:${key}`);
    },
  };
}
