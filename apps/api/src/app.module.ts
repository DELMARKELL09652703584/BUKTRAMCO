import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { loadEnv } from './config/env';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { ChargingModule } from './modules/charging/charging.module';
import { DispatchModule } from './modules/dispatch/dispatch.module';
import { FleetModule } from './modules/fleet/fleet.module';
import { GovernanceModule } from './modules/governance/governance.module';
import { HealthModule } from './modules/health/health.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RemittancesModule } from './modules/remittances/remittances.module';
import { SupportModule } from './modules/support/support.module';
import { TelemetryModule } from './modules/telemetry/telemetry.module';
import { QueuesModule } from './queues/queues.module';
import { RealtimeModule } from './realtime/realtime.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: loadEnv().isTestRun ? 10_000 : 300,
      },
    ]),
    DatabaseModule,
    RedisModule,
    QueuesModule,
    RealtimeModule,
    HealthModule,
    AuthModule,
    BookingsModule,
    DispatchModule,
    FleetModule,
    ChargingModule,
    RemittancesModule,
    SupportModule,
    GovernanceModule,
    TelemetryModule,
    PaymentsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
