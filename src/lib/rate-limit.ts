interface RateBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, RateBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): RateLimitResult {
  const existing = memoryBuckets.get(key);
  if (!existing || nowMs >= existing.resetAtMs) {
    const resetAtMs = nowMs + windowMs;
    memoryBuckets.set(key, { count: 1, resetAtMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), resetAtMs };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAtMs: existing.resetAtMs };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAtMs: existing.resetAtMs,
  };
}

export function clearRateLimitBuckets(): void {
  memoryBuckets.clear();
}
