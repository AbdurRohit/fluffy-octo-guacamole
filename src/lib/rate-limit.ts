// Tiny in-memory sliding-window limiter. Enough to stop one user from
// burning the shared free-tier Gemini quota (or brute-forcing the login) on a
// single server instance. A multi-instance deployment would use Redis/Upstash.

const buckets = new Map<string, number[]>();

function recent(key: string, windowMs: number, now: number): number[] {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  buckets.set(key, hits);
  return hits;
}

/** Is this key already at its limit? Does not count as a hit. */
export function isRateLimited(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
  return recent(key, windowMs, now).length >= limit;
}

/** Count one hit (e.g. a failed login). */
export function recordHit(key: string, now: number = Date.now()): void {
  const hits = buckets.get(key) ?? [];
  hits.push(now);
  buckets.set(key, hits);
}

/** Check and count in one step (for actions where every call costs something, like AI calls). */
export function rateLimit(key: string, limit: number, windowMs: number, now: number = Date.now()): { ok: boolean; retryAfterMs: number } {
  const hits = recent(key, windowMs, now);
  if (hits.length >= limit) return { ok: false, retryAfterMs: windowMs - (now - hits[0]!) };
  recordHit(key, now);
  return { ok: true, retryAfterMs: 0 };
}

export function resetRateLimits() {
  buckets.clear();
}
