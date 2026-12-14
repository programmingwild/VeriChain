/**
 * Lightweight fixed-window rate limiter for API routes.
 *
 * Limitation: state is per server process. On serverless platforms use a
 * shared store (Redis/KV) for a global limit; the per-process limit still
 * protects each instance.
 */
const buckets = new Map();
const MAX_BUCKETS = 10_000;

function clientKey(req) {
  // X-Forwarded-For is spoofable unless we know a trusted proxy set it.
  if (process.env.TRUST_PROXY === "true") {
    const hops = String(req.headers["x-forwarded-for"] || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const index = hops.length - Number(process.env.TRUST_PROXY_HOPS || 1);
    if (index >= 0 && hops[index]) return hops[index];
  }
  return req.socket?.remoteAddress || "unknown";
}

function cleanup(now) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Bound memory even when keys keep changing before they expire.
  while (buckets.size > MAX_BUCKETS) {
    buckets.delete(buckets.keys().next().value);
  }
}

/**
 * @returns {{ok:boolean, remaining:number, retryAfter:number}}
 */
export function rateLimit(req, { name, max = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  cleanup(now);
  const key = `${name}:${clientKey(req)}`;
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  const remaining = Math.max(0, max - bucket.count);
  return {
    ok: bucket.count <= max,
    remaining,
    retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
  };
}

export function rejectRateLimited(res, result) {
  res.setHeader("Retry-After", String(result.retryAfter));
  return res.status(429).json({
    success: false,
    error: "Too many requests. Please try again shortly.",
  });
}
