import Redis from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Production Redis-backed cache, GEO index, and Pub/Sub service.
 * Uses `ioredis` when REDIS_URL is configured; falls back cleanly to an in-memory TTL store
 * for local development and automated test runs.
 */
const memoryCache = new Map();
const memoryGeo = new Map(); // orgId -> Map<vehicleId, { lat, lng, meta, updatedAt }>

let redisClient = null;
let redisInitAttempted = false;
let pubClient = null;
let subClient = null;
let nestRedisBridge = null;

export function setRedisServiceBridge(redisService) {
  nestRedisBridge = redisService || null;
}

function buildRedisOptions(url) {
  const isTls = url.startsWith('rediss://');
  return {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    lazyConnect: false,
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
    retryStrategy(times) {
      if (times > 5) return null;
      return Math.min(times * 250, 2000);
    },
  };
}

export function getRedisClient() {
  if (!env.redisUrl) return null;
  if (!redisInitAttempted) {
    redisInitAttempted = true;
    try {
      redisClient = new Redis(env.redisUrl, buildRedisOptions(env.redisUrl));
      redisClient.on('error', err => {
        logger.warn({ err: err.message }, 'Redis client error (falling back to local TTL cache)');
      });
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to initialize Redis client');
      redisClient = null;
    }
  }
  return redisClient;
}

export function getPubSubClients() {
  if (!env.redisUrl) return { pub: null, sub: null };
  if (!pubClient || !subClient) {
    try {
      pubClient = new Redis(env.redisUrl, buildRedisOptions(env.redisUrl));
      subClient = new Redis(env.redisUrl, buildRedisOptions(env.redisUrl));
      pubClient.on('error', err => logger.warn({ err: err.message }, 'Redis Pub client error'));
      subClient.on('error', err => logger.warn({ err: err.message }, 'Redis Sub client error'));
    } catch (err) {
      logger.warn({ err: err.message }, 'Failed to initialize Redis Pub/Sub clients');
      pubClient = null;
      subClient = null;
    }
  }
  return { pub: pubClient, sub: subClient };
}

export async function cacheSet(key, value, ttlSeconds = 300) {
  if (nestRedisBridge) {
    await nestRedisBridge.setJson(key, value, ttlSeconds);
    return;
  }
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memoryCache.set(key, { value, expiresAt });
  const client = getRedisClient();
  if (client && client.status === 'ready') {
    try {
      await client.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.round(ttlSeconds)));
    } catch {
      // Fall back silently to memoryCache
    }
  }
}

export async function cacheGet(key) {
  if (nestRedisBridge) {
    return nestRedisBridge.getJson(key);
  }
  const client = getRedisClient();
  if (client && client.status === 'ready') {
    try {
      const raw = await client.get(key);
      if (raw !== null) {
        return JSON.parse(raw);
      }
    } catch {
      // Fall back to memoryCache
    }
  }
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

export async function cacheDel(key) {
  if (nestRedisBridge) {
    await nestRedisBridge.del(key);
    return;
  }
  memoryCache.delete(key);
  const client = getRedisClient();
  if (client && client.status === 'ready') {
    try {
      await client.del(key);
    } catch {
      // Ignore Redis delete failure
    }
  }
}

/**
 * Updates live EV coordinates in Redis GEO (and local fallback) for sub-10ms proximity queries.
 */
export async function geoUpdateVehicle(organizationId, vehicleId, lat, lng, meta = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  const orgKey = organizationId || 'ORG-001';
  if (!memoryGeo.has(orgKey)) memoryGeo.set(orgKey, new Map());
  memoryGeo.get(orgKey).set(vehicleId, {
    vehicleId,
    lat,
    lng,
    meta,
    updatedAt: new Date().toISOString(),
  });

  const client = getRedisClient();
  if (client && client.status === 'ready') {
    try {
      await client.geoadd(`fleet:${orgKey}:geo`, lng, lat, vehicleId);
      await client.set(`fleet:${orgKey}:state:${vehicleId}`, JSON.stringify({ lat, lng, ...meta, updatedAt: new Date().toISOString() }), 'EX', 600);
    } catch {
      // Keep memory fallback fresh
    }
  }
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function geoSearchNearbyVehicles(organizationId, lat, lng, radiusKm = 15) {
  const orgKey = organizationId || 'ORG-001';
  const client = getRedisClient();
  if (client && client.status === 'ready') {
    try {
      const results = await client.geosearch(
        `fleet:${orgKey}:geo`,
        'FROMLONLAT',
        lng,
        lat,
        'BYRADIUS',
        radiusKm,
        'km',
        'ASC',
        'WITHDIST',
      );
      return results.map(([vehicleId, dist]) => ({
        vehicleId,
        distanceKm: Number(Number(dist).toFixed(2)),
      }));
    } catch {
      // Fall back to memoryGeo
    }
  }
  const orgMap = memoryGeo.get(orgKey);
  if (!orgMap) return [];
  return [...orgMap.values()]
    .map(v => ({
      vehicleId: v.vehicleId,
      distanceKm: Number(haversineKm(lat, lng, v.lat, v.lng).toFixed(2)),
      meta: v.meta,
    }))
    .filter(v => v.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function cacheStats() {
  const now = Date.now();
  let activeKeys = 0;
  for (const [k, v] of memoryCache.entries()) {
    if (now > v.expiresAt) memoryCache.delete(k);
    else activeKeys += 1;
  }
  const client = getRedisClient();
  const redisReady = Boolean(client && client.status === 'ready');
  return {
    mode: redisReady ? 'redis-connected' : env.redisUrl ? 'redis-fallback-memory' : 'in-memory-ttl-cache',
    redisConfigured: Boolean(env.redisUrl),
    redisReady,
    activeKeys,
    trackedGeoOrgs: memoryGeo.size,
  };
}

export async function closeCacheConnections() {
  const closers = [redisClient, pubClient, subClient]
    .filter(Boolean)
    .map(c => c.quit().catch(() => c.disconnect()));
  await Promise.all(closers);
  redisClient = null;
  pubClient = null;
  subClient = null;
  redisInitAttempted = false;
}
