type Bucket = { count: number; resetAt: number };

const globalForLimit = globalThis as unknown as { __ccRateBuckets?: Map<string, Bucket> };
const buckets = globalForLimit.__ccRateBuckets ?? new Map<string, Bucket>();
globalForLimit.__ccRateBuckets = buckets;

/**
 * Simple in-process fixed-window rate limiter.
 * For horizontally scaled production deployments, back this with Redis.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfter: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count, retryAfter: 0 };
}

if (buckets.size > 5000) {
  const now = Date.now();
  for (const [key, value] of buckets) if (value.resetAt < now) buckets.delete(key);
}
