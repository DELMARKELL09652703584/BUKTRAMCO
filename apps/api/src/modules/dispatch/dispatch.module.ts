import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Injectable,
  Module,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { and, eq, sql } from 'drizzle-orm';
import { evaluateRangeGuard } from '@buktramco/domain';
import { assignDispatchSchema, type AssignDispatchDto } from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { bookings, vehicles } from '../../database/schema';
import { RealtimeGateway } from '../../realtime/realtime.module';
import { BookingsModule, BookingsService } from '../bookings/bookings.module';

@Injectable()
export class DispatchService {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly bookingsService: BookingsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async assignVehicle(user: AuthUser, dto: AssignDispatchDto) {
    if (this.dbService.db) {
      return this.dbService.db.transaction(async tx => {
        // Row-level lock prevents concurrent double-dispatch of the same EV
        const lockedVehicleRes = await tx.execute(
          sql`select id, battery_pct, range_km, status from public.vehicles
              where id = ${dto.vehicleId} and organization_id = ${user.organizationId}
              for update skip locked`,
        );
        const vehicle = lockedVehicleRes.rows[0] as
          | { id: string; battery_pct: number; range_km: number; status: string }
          | undefined;
        if (!vehicle) {
          throw new ConflictException('Vehicle is unavailable or currently locked by another dispatch transaction.');
        }

        const guard = evaluateRangeGuard({
          batteryPct: Number(vehicle.battery_pct),
          availableRangeKm: Number(vehicle.range_km),
          tripDistanceKm: dto.tripDistanceKm,
        });
        if (!guard.allowed) {
          throw new BadRequestException({ error: guard.reason, rangeGuard: guard });
        }

        const [updatedBooking] = await tx
          .update(bookings)
          .set({
            assignedVehicleId: dto.vehicleId,
            assignedDriverId: dto.driverId,
            status: 'driver_assigned',
          })
          .where(and(eq(bookings.id, dto.bookingId), eq(bookings.organizationId, user.organizationId)))
          .returning();

        if (!updatedBooking) {
          throw new NotFoundException('Booking not found.');
        }

        await tx
          .update(vehicles)
          .set({ status: 'on-trip', updatedAt: new Date() })
          .where(and(eq(vehicles.id, dto.vehicleId), eq(vehicles.organizationId, user.organizationId)));

        this.realtime.emitEvent(
          'booking.updated',
          { booking: updatedBooking, rangeGuard: guard },
          {
            organizationId: user.organizationId,
            passengerUserId: updatedBooking.passengerUserId,
            driverId: dto.driverId,
          },
        );

        return { booking: updatedBooking, rangeGuard: guard };
      });
    }

    // Local in-memory fallback when DATABASE_URL is not configured
    const booking = this.bookingsService.findMemoryBooking(dto.bookingId, user.organizationId);
    if (!booking) throw new NotFoundException('Booking not found.');

    const guard = evaluateRangeGuard({
      batteryPct: 82,
      availableRangeKm: 240,
      tripDistanceKm: dto.tripDistanceKm,
    });
    if (!guard.allowed) {
      throw new BadRequestException({ error: guard.reason, rangeGuard: guard });
    }

    booking.assignedVehicleId = dto.vehicleId;
    booking.assignedDriverId = dto.driverId;
    booking.status = 'driver_assigned';

    this.realtime.emitEvent(
      'booking.updated',
      { booking, rangeGuard: guard },
      {
        organizationId: user.organizationId,
        passengerUserId: booking.passengerUserId,
        driverId: dto.driverId,
      },
    );

    return { booking, rangeGuard: guard };
  }
}

@ApiTags('dispatch')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('dispatch')
export class DispatchController {
  constructor(private readonly dispatchService: DispatchService) {}

  @Post('assign')
  @RequirePermission('dispatch.assign.own')
  assign(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(assignDispatchSchema)) dto: AssignDispatchDto,
  ) {
    return this.dispatchService.assignVehicle(req.user, dto);
  }
}

@Module({
  imports: [BookingsModule],
  controllers: [DispatchController],
  providers: [DispatchService],
})
export class DispatchModule {}
