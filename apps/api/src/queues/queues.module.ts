import crypto from 'node:crypto';
import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { loadEnv } from '../config/env';
import { DatabaseService } from '../database/database.service';
import { gpsTelemetryLogs } from '../database/schema';
import { sendVerificationCode } from '../operations/services/otpDelivery.js';

export interface TelemetryJobPayload {
  organizationId: string;
  vehicleId: string;
  driverId?: string | null;
  lat: number;
  lng: number;
  speedKph?: number;
  batteryPct?: number | null;
  recordedAt?: string;
}

export interface NotificationJobPayload {
  channel: 'sms' | 'email' | 'push';
  email?: string;
  phone?: string;
  code?: string;
  purpose?: string;
  fullName?: string;
  message?: string;
}

@Injectable()
export class QueuesService implements OnModuleDestroy {
  private readonly notificationsQueue: Queue | null = null;
  private readonly telemetryQueue: Queue | null = null;
  private readonly notificationsWorker: Worker | null = null;
  private readonly telemetryWorker: Worker | null = null;
  public readonly enabled: boolean;
  public processedTelemetryCount = 0;
  public processedNotificationsCount = 0;

  constructor(private readonly dbService: DatabaseService) {
    const env = loadEnv();
    this.enabled = Boolean(env.redisUrl);
    if (env.redisUrl) {
      const connection = { url: env.redisUrl };
      this.notificationsQueue = new Queue('buktramco-notifications', { connection });
      this.telemetryQueue = new Queue('buktramco-telemetry-flush', { connection });

      this.telemetryWorker = new Worker<TelemetryJobPayload>(
        'buktramco-telemetry-flush',
        async job => this.processTelemetryJob(job.data),
        { connection, concurrency: 5 },
      );

      this.notificationsWorker = new Worker<NotificationJobPayload>(
        'buktramco-notifications',
        async job => this.processNotificationJob(job.data),
        { connection, concurrency: 5 },
      );

      this.telemetryWorker.on('error', () => {});
      this.notificationsWorker.on('error', () => {});
    }
  }

  async enqueueNotification(jobName: string, payload: NotificationJobPayload): Promise<boolean> {
    if (!this.notificationsQueue) return false;
    await this.notificationsQueue.add(jobName, payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 500,
    });
    return true;
  }

  async enqueueTelemetryFlush(payload: TelemetryJobPayload): Promise<boolean> {
    if (!this.telemetryQueue) return false;
    await this.telemetryQueue.add('flush-gps-ping', payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 500 },
      removeOnComplete: 1000,
    });
    return true;
  }

  /**
   * BullMQ Worker handler: persists GPS telemetry breadcrumbs to PostgreSQL via Drizzle ORM.
   */
  async processTelemetryJob(payload: TelemetryJobPayload): Promise<{ persisted: boolean; id: string }> {
    const id = `GPS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    if (this.dbService.db) {
      await this.dbService.db.insert(gpsTelemetryLogs).values({
        id,
        organizationId: payload.organizationId || 'ORG-001',
        vehicleId: payload.vehicleId,
        driverId: payload.driverId || null,
        lat: payload.lat,
        lng: payload.lng,
        speedKph: payload.speedKph ?? 0,
        batteryPct: payload.batteryPct ?? null,
        recordedAt: payload.recordedAt ? new Date(payload.recordedAt) : new Date(),
      });
    }
    this.processedTelemetryCount += 1;
    return { persisted: Boolean(this.dbService.db), id };
  }

  /**
   * BullMQ Worker handler: delivers SMS/Email OTP or operational notifications with retry support.
   */
  async processNotificationJob(payload: NotificationJobPayload): Promise<{ delivered: boolean; channel: string }> {
    this.processedNotificationsCount += 1;
    if ((payload.channel === 'email' || payload.channel === 'sms') && payload.code) {
      const res = await sendVerificationCode({
        email: payload.email,
        phone: payload.phone,
        code: payload.code,
        purpose: payload.purpose || 'notification',
        fullName: payload.fullName,
      });
      return { delivered: Boolean(res?.delivered), channel: res?.channel || payload.channel };
    }
    return { delivered: true, channel: payload.channel };
  }

  getStats() {
    return {
      enabled: this.enabled,
      workersRunning: Boolean(this.telemetryWorker && this.notificationsWorker),
      processedTelemetryCount: this.processedTelemetryCount,
      processedNotificationsCount: this.processedNotificationsCount,
    };
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [this.telemetryWorker, this.notificationsWorker, this.notificationsQueue, this.telemetryQueue]
        .filter((resource): resource is Worker | Queue => Boolean(resource))
        .map(resource => resource.close().catch(() => {})),
    );
  }
}

@Global()
@Module({
  providers: [QueuesService],
  exports: [QueuesService],
})
export class QueuesModule {}
