import { Body, Controller, Get, Module, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  nearbyQuerySchema,
  telemetryPingSchema,
  type NearbyQueryDto,
  type TelemetryPingDto,
} from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { QueuesService } from '../../queues/queues.module';
import { RealtimeGateway } from '../../realtime/realtime.module';
import { RedisService } from '../../redis/redis.module';

@ApiTags('telemetry')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('telemetry')
export class TelemetryController {
  constructor(
    private readonly redis: RedisService,
    private readonly queues: QueuesService,
    private readonly realtime: RealtimeGateway,
  ) {}

  @Post('ping')
  @RequirePermission('driver.telemetry.write')
  async ping(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(telemetryPingSchema)) dto: TelemetryPingDto,
  ) {
    const recordedAt = new Date().toISOString();
    await this.redis.geoUpdateVehicle(req.user.organizationId, dto.vehicleId, dto.lat, dto.lng, {
      driverId: req.user.driverId,
      speedKph: dto.speedKph,
      batteryPct: dto.batteryPct ?? null,
      rangeKm: dto.rangeKm ?? null,
    });

    // Enqueue async batch flush to PostgreSQL via BullMQ (non-blocking)
    await this.queues.enqueueTelemetryFlush({
      organizationId: req.user.organizationId,
      vehicleId: dto.vehicleId,
      driverId: req.user.driverId,
      lat: dto.lat,
      lng: dto.lng,
      speedKph: dto.speedKph,
      batteryPct: dto.batteryPct ?? null,
      recordedAt,
    });

    this.realtime.emitEvent(
      'fleet.telemetry',
      {
        vehicleId: dto.vehicleId,
        driverId: req.user.driverId,
        lat: dto.lat,
        lng: dto.lng,
        speedKph: dto.speedKph,
        batteryPct: dto.batteryPct ?? null,
        recordedAt,
      },
      {
        organizationId: req.user.organizationId,
        driverId: req.user.driverId,
      },
    );

    return { ok: true, vehicleId: dto.vehicleId, recordedAt };
  }

  @Get('nearby')
  @RequirePermission('fleet.read.own')
  async nearby(
    @Req() req: { user: AuthUser },
    @Query(new ZodValidationPipe(nearbyQuerySchema)) query: NearbyQueryDto,
  ) {
    const vehicles = await this.redis.geoSearchNearbyVehicles(
      req.user.organizationId,
      query.lat,
      query.lng,
      query.radiusKm,
    );
    return { vehicles };
  }
}

@Module({
  controllers: [TelemetryController],
})
export class TelemetryModule {}
