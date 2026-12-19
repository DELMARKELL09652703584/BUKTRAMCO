import crypto from 'node:crypto';
import { Body, Controller, Get, Injectable, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { desc, eq } from 'drizzle-orm';
import { startChargingSessionSchema, type StartChargingSessionDto } from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { chargingSessions, chargingStations } from '../../database/schema';
import { RealtimeGateway } from '../../realtime/realtime.module';

export interface ChargingSessionRecord {
  id: string;
  organizationId: string;
  vehicleId: string;
  stationId: string;
  driverId: string | null;
  startBatteryPct: number;
  endBatteryPct: number | null;
  energyKwh: number | null;
  status: string;
  notes: string | null;
  startedAt: string;
}

@Injectable()
export class ChargingService {
  private readonly memoryStations = [
    {
      id: 'STN-01',
      organizationId: 'ORG-001',
      name: 'Valencia EV Depot Fast Charger',
      location: 'Valencia City, Bukidnon',
      lat: 7.9064,
      lng: 125.0942,
      totalPorts: 6,
      availablePorts: 4,
      powerKw: 60,
      status: 'online',
    },
  ];
  private readonly memorySessions: ChargingSessionRecord[] = [];

  constructor(
    private readonly dbService: DatabaseService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listStations(organizationId: string) {
    if (this.dbService.db) {
      return this.dbService.db
        .select()
        .from(chargingStations)
        .where(eq(chargingStations.organizationId, organizationId));
    }
    return this.memoryStations.filter(s => s.organizationId === organizationId);
  }

  async listSessions(organizationId: string): Promise<ChargingSessionRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(chargingSessions)
        .where(eq(chargingSessions.organizationId, organizationId))
        .orderBy(desc(chargingSessions.startedAt))
        .limit(100);
      return rows.map(r => ({
        id: r.id,
        organizationId: r.organizationId,
        vehicleId: r.vehicleId,
        stationId: r.stationId,
        driverId: r.driverId,
        startBatteryPct: r.startBatteryPct,
        endBatteryPct: r.endBatteryPct,
        energyKwh: r.energyKwh,
        status: r.status,
        notes: r.notes,
        startedAt: r.startedAt.toISOString(),
      }));
    }
    return this.memorySessions.filter(s => s.organizationId === organizationId);
  }

  async startSession(user: AuthUser, dto: StartChargingSessionDto): Promise<ChargingSessionRecord> {
    const id = `CHG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: ChargingSessionRecord = {
      id,
      organizationId: user.organizationId,
      vehicleId: dto.vehicleId,
      stationId: dto.stationId,
      driverId: user.driverId,
      startBatteryPct: dto.startBatteryPct,
      endBatteryPct: null,
      energyKwh: null,
      status: 'active',
      notes: dto.notes || null,
      startedAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(chargingSessions).values({
        id: record.id,
        organizationId: record.organizationId,
        vehicleId: record.vehicleId,
        stationId: record.stationId,
        driverId: record.driverId,
        startBatteryPct: record.startBatteryPct,
        status: record.status,
        notes: record.notes,
      });
    } else {
      this.memorySessions.unshift(record);
    }

    this.realtime.emitEvent('charging.started', { session: record }, { organizationId: user.organizationId });
    return record;
  }
}

@ApiTags('charging')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('charging')
export class ChargingController {
  constructor(private readonly chargingService: ChargingService) {}

  @Get('stations')
  @RequirePermission('fleet.read.own')
  async stations(@Req() req: { user: AuthUser }) {
    return { stations: await this.chargingService.listStations(req.user.organizationId) };
  }

  @Get('sessions')
  @RequirePermission('fleet.read.own')
  async sessions(@Req() req: { user: AuthUser }) {
    return { sessions: await this.chargingService.listSessions(req.user.organizationId) };
  }

  @Post('sessions')
  @RequirePermission('fleet.manage.own')
  async start(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(startChargingSessionSchema)) dto: StartChargingSessionDto,
  ) {
    return { session: await this.chargingService.startSession(req.user, dto) };
  }
}

@Module({
  controllers: [ChargingController],
  providers: [ChargingService],
})
export class ChargingModule {}
