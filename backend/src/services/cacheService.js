import { env } from '../config/env.js';
import net from 'node:net';

/**
 * Redis-compatible live GPS & operational state cache.
 * Uses REDIS_URL (RESP2 over TCP) when configured; falls back cleanly to in-memory TTL cache.
 */
const memoryCache = new Map();

function getRedisUrl() {
  return env.isTestRun ? '' : (process.env.REDIS_URL || '').trim();
}

function sendRedisCommand(args) {
  const rawUrl = getRedisUrl();
  if (!rawUrl) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const parsed = new URL(rawUrl);
      const socket = net.createConnection({
        host: parsed.hostname || '127.0.0.1',
        port: Number(parsed.port || 6379),
        timeout: 1200,
      });
      const resp = `*${args.length}\r\n${args.map(a => `$${Buffer.byteLength(String(a))}\r\n${a}\r\n`).join('')}`;
      let out = '';
      socket.on('connect', () => socket.write(resp));
      socket.on('data', chunk => {
        out += chunk.toString();
        socket.end();
      });
      socket.on('end', () => resolve(out.trim()));
      socket.on('error', () => resolve(null));
      socket.on('timeout', () => {
        socket.destroy();
        resolve(null);
      });
    } catch {
      resolve(null);
    }
  });
}

export async function cacheSet(key, value, ttlSeconds = 300) {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memoryCache.set(key, { value, expiresAt });
  if (getRedisUrl()) {
    await sendRedisCommand(['SETEX', key, String(ttlSeconds), JSON.stringify(value)]);
  }
}

export function cacheGet(key) {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheStats() {
  const now = Date.now();
  let activeKeys = 0;
  for (const [k, v] of memoryCache.entries()) {
    if (now > v.expiresAt) memoryCache.delete(k);
    else activeKeys += 1;
  }
  return {
    mode: getRedisUrl() ? 'redis-configured' : 'in-memory-ttl-cache',
    redisConfigured: Boolean(getRedisUrl()),
    activeKeys,
  };
}
