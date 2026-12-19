import crypto from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { and, eq } from 'drizzle-orm';
import {
  createVehicleSchema,
  updateVehicleStatusSchema,
  type CreateVehicleDto,
  type UpdateVehicleStatusDto,
} from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { vehicles } from '../../database/schema';
import { RealtimeGateway } from '../../realtime/realtime.module';

export interface VehicleRecord {
  id: string;
  organizationId: string;
  plateNo: string;
  model: string;
  assignedDriverId: string | null;
  batteryPct: number;
  rangeKm: number;
  status: string;
  updatedAt: string;
}

@Injectable()
export class FleetService {
  private readonly memoryVehicles: VehicleRecord[] = [
    {
      id: 'EV-01',
      organizationId: 'ORG-001',
      plateNo: 'BUK-EV-101',
      model: 'BYD Dolphin EV',
      assignedDriverId: 'DRV-01',
      batteryPct: 86,
      rangeKm: 265,
      status: 'available',
      updatedAt: new Date().toISOString(),
    },
  ];

  constructor(
    private readonly dbService: DatabaseService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listVehicles(organizationId: string): Promise<VehicleRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(vehicles)
        .where(eq(vehicles.organizationId, organizationId));
      return rows.map(r => ({
        id: r.id,
        organizationId: r.organizationId,
        plateNo: r.plateNo,
        model: r.model,
        assignedDriverId: r.assignedDriverId,
        batteryPct: r.batteryPct,
        rangeKm: r.rangeKm,
        status: r.status,
        updatedAt: r.updatedAt.toISOString(),
      }));
    }
    return this.memoryVehicles.filter(v => v.organizationId === organizationId);
  }

  async createVehicle(user: AuthUser, dto: CreateVehicleDto): Promise<VehicleRecord> {
    const id = `EV-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const record: VehicleRecord = {
      id,
      organizationId: user.organizationId,
      plateNo: dto.plateNo.toUpperCase(),
      model: dto.model,
      assignedDriverId: dto.assignedDriverId || null,
      batteryPct: dto.batteryPct,
      rangeKm: dto.rangeKm,
      status: 'available',
      updatedAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(vehicles).values({
        id: record.id,
        organizationId: record.organizationId,
        plateNo: record.plateNo,
        model: record.model,
        assignedDriverId: record.assignedDriverId,
        batteryPct: record.batteryPct,
        rangeKm: record.rangeKm,
        status: record.status,
      });
    } else {
      this.memoryVehicles.push(record);
    }

    this.realtime.emitEvent('fleet.vehicle_created', { vehicle: record }, { organizationId: user.organizationId });
    return record;
  }

  async updateStatus(user: AuthUser, vehicleId: string, dto: UpdateVehicleStatusDto): Promise<VehicleRecord> {
    if (this.dbService.db) {
      const [updated] = await this.dbService.db
        .update(vehicles)
        .set({
          status: dto.status,
          ...(dto.batteryPct !== undefined ? { batteryPct: dto.batteryPct } : {}),
          ...(dto.rangeKm !== undefined ? { rangeKm: dto.rangeKm } : {}),
          updatedAt: new Date(),
        })
        .where(and(eq(vehicles.id, vehicleId), eq(vehicles.organizationId, user.organizationId)))
        .returning();
      if (!updated) throw new NotFoundException('Vehicle not found.');
      const record: VehicleRecord = {
        id: updated.id,
        organizationId: updated.organizationId,
        plateNo: updated.plateNo,
        model: updated.model,
        assignedDriverId: updated.assignedDriverId,
        batteryPct: updated.batteryPct,
        rangeKm: updated.rangeKm,
        status: updated.status,
        updatedAt: updated.updatedAt.toISOString(),
      };
      this.realtime.emitEvent('fleet.vehicle_updated', { vehicle: record }, { organizationId: user.organizationId });
      return record;
    }

    const found = this.memoryVehicles.find(v => v.id === vehicleId && v.organizationId === user.organizationId);
    if (!found) throw new NotFoundException('Vehicle not found.');
    found.status = dto.status;
    if (dto.batteryPct !== undefined) found.batteryPct = dto.batteryPct;
    if (dto.rangeKm !== undefined) found.rangeKm = dto.rangeKm;
    found.updatedAt = new Date().toISOString();
    this.realtime.emitEvent('fleet.vehicle_updated', { vehicle: found }, { organizationId: user.organizationId });
    return found;
  }
}

@ApiTags('fleet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('fleet')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get('vehicles')
  @RequirePermission('fleet.read.own')
  async list(@Req() req: { user: AuthUser }) {
    return { vehicles: await this.fleetService.listVehicles(req.user.organizationId) };
  }

  @Post('vehicles')
  @RequirePermission('fleet.manage.own')
  async create(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(createVehicleSchema)) dto: CreateVehicleDto,
  ) {
    return { vehicle: await this.fleetService.createVehicle(req.user, dto) };
  }

  @Patch('vehicles/:id/status')
  @RequirePermission('fleet.manage.own')
  async updateStatus(
    @Req() req: { user: AuthUser },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateVehicleStatusSchema)) dto: UpdateVehicleStatusDto,
  ) {
    return { vehicle: await this.fleetService.updateStatus(req.user, id, dto) };
  }
}

@Module({
  controllers: [FleetController],
  providers: [FleetService],
  exports: [FleetService],
})
export class FleetModule {}
