import { env } from '../config/env.js';

/**
 * Lightweight sliding-window API rate limiter to protect auth, booking,
 * and payment/remittance endpoints against abuse and brute-force attempts.
 */
export function createRateLimiter({ windowMs = 60_000, max = 60, name = 'api' } = {}) {
  const buckets = new Map();

  return (req, res, next) => {
    if (env.isTestRun) return next();

    const now = Date.now();
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const identity = req.user?.id ? `${req.user.id}:${clientIp}` : String(clientIp);
    const key = `${name}:${identity}`;

    const entry = buckets.get(key) || { timestamps: [] };
    entry.timestamps = entry.timestamps.filter(ts => now - ts < windowMs);

    if (entry.timestamps.length >= max) {
      const retrySec = Math.max(1, Math.ceil((entry.timestamps[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      return res.status(429).json({
        error: `Too many ${name} requests. Please wait ${retrySec}s and try again.`,
      });
    }

    entry.timestamps.push(now);
    buckets.set(key, entry);

    if (buckets.size > 2000) {
      for (const [k, v] of buckets.entries()) {
        if (!v.timestamps.length || now - v.timestamps[v.timestamps.length - 1] > windowMs) {
          buckets.delete(k);
        }
      }
    }

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.timestamps.length)));
    return next();
  };
}
