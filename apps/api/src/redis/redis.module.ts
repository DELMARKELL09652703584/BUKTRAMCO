import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { haversineKm } from '@buktramco/domain';
import { loadEnv } from '../config/env';

interface CachedItem {
  value: unknown;
  expiresAt: number;
}

interface GeoPoint {
  vehicleId: string;
  lat: number;
  lng: number;
  meta: Record<string, unknown>;
  updatedAt: string;
}

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis | null = null;
  private readonly pubClient: Redis | null = null;
  private readonly subClient: Redis | null = null;
  private readonly memoryCache = new Map<string, CachedItem>();
  private readonly memoryGeo = new Map<string, Map<string, GeoPoint>>();
  public readonly isConfigured: boolean;

  constructor() {
    const env = loadEnv();
    this.isConfigured = Boolean(env.redisUrl);
    if (env.redisUrl) {
      const opts = {
        maxRetriesPerRequest: 2,
        enableReadyCheck: true,
        ...(env.redisUrl.startsWith('rediss://') ? { tls: { rejectUnauthorized: false } } : {}),
      };
      this.client = new Redis(env.redisUrl, opts);
      this.pubClient = new Redis(env.redisUrl, opts);
      this.subClient = new Redis(env.redisUrl, opts);
      this.client.on('error', () => {});
      this.pubClient.on('error', () => {});
      this.subClient.on('error', () => {});
    }
  }

  get isReady(): boolean {
    return Boolean(this.client && this.client.status === 'ready');
  }

  getPubSub(): { pub: Redis | null; sub: Redis | null } {
    return { pub: this.pubClient, sub: this.subClient };
  }

  async setJson(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    this.memoryCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    if (this.client && this.client.status === 'ready') {
      await this.client.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.round(ttlSeconds))).catch(() => {});
    }
  }

  async getJson<T = unknown>(key: string): Promise<T | null> {
    if (this.client && this.client.status === 'ready') {
      try {
        const raw = await this.client.get(key);
        if (raw !== null) return JSON.parse(raw) as T;
      } catch {
        // fallback to memory
      }
    }
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.value as T;
  }

  async del(key: string): Promise<void> {
    this.memoryCache.delete(key);
    if (this.client && this.client.status === 'ready') {
      await this.client.del(key).catch(() => {});
    }
  }

  async geoUpdateVehicle(
    organizationId: string,
    vehicleId: string,
    lat: number,
    lng: number,
    meta: Record<string, unknown> = {},
  ): Promise<void> {
    const orgKey = organizationId || 'ORG-001';
    if (!this.memoryGeo.has(orgKey)) this.memoryGeo.set(orgKey, new Map());
    this.memoryGeo.get(orgKey)!.set(vehicleId, {
      vehicleId,
      lat,
      lng,
      meta,
      updatedAt: new Date().toISOString(),
    });

    if (this.client && this.client.status === 'ready') {
      await this.client.geoadd(`fleet:${orgKey}:geo`, lng, lat, vehicleId).catch(() => {});
      await this.client
        .set(`fleet:${orgKey}:state:${vehicleId}`, JSON.stringify({ lat, lng, ...meta, updatedAt: new Date().toISOString() }), 'EX', 600)
        .catch(() => {});
    }
  }

  async geoSearchNearbyVehicles(
    organizationId: string,
    lat: number,
    lng: number,
    radiusKm = 15,
  ): Promise<Array<{ vehicleId: string; distanceKm: number; meta?: Record<string, unknown> }>> {
    const orgKey = organizationId || 'ORG-001';
    if (this.client && this.client.status === 'ready') {
      try {
        const res = (await this.client.geosearch(
          `fleet:${orgKey}:geo`,
          'FROMLONLAT',
          lng,
          lat,
          'BYRADIUS',
          radiusKm,
          'km',
          'ASC',
          'WITHDIST',
        )) as Array<[string, string]>;
        return res.map(([vehicleId, dist]) => ({
          vehicleId,
          distanceKm: Number(Number(dist).toFixed(2)),
        }));
      } catch {
        // fallback to memoryGeo
      }
    }
    const orgMap = this.memoryGeo.get(orgKey);
    if (!orgMap) return [];
    return [...orgMap.values()]
      .map(v => ({
        vehicleId: v.vehicleId,
        distanceKm: haversineKm(lat, lng, v.lat, v.lng),
        meta: v.meta,
      }))
      .filter(v => v.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [this.client, this.pubClient, this.subClient]
        .filter((c): c is Redis => Boolean(c))
        .map(c => c.quit().catch(() => c.disconnect())),
    );
  }
}

@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
