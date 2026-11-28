/**
 * Lightweight fixed-window rate limiter for API routes.
 *
 * Limitation: state is per server process. On serverless platforms use a
 * shared store (Redis/KV) for a global limit; the per-process limit still
 * protects each instance.
 */
const buckets = new Map();

function clientKey(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = typeof forwarded === "string"
    ? forwarded.split(",")[0].trim()
    : req.socket?.remoteAddress || "unknown";
  return ip;
}

function cleanup(now) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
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
