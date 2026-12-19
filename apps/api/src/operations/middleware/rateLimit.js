import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function shouldSkipRateLimit(req) {
  if (env.isTestRun && req.headers['x-test-rate-limit'] !== '1') {
    return true;
  }
  return false;
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    error: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    error: 'Rate limit exceeded. Please slow down your requests.',
  },
});

export const webhookRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: shouldSkipRateLimit,
  message: {
    error: 'Webhook rate limit exceeded.',
  },
});
