import crypto from 'node:crypto';
import { Body, Controller, Get, Injectable, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { desc, eq } from 'drizzle-orm';
import { estimateFarePhp, haversineKm } from '@buktramco/domain';
import { createBookingSchema, type CreateBookingDto } from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { bookings } from '../../database/schema';
import { RealtimeGateway } from '../../realtime/realtime.module';

export interface BookingRecord {
  id: string;
  organizationId: string;
  passengerUserId: string | null;
  passengerName: string;
  pickup: string;
  dropoff: string;
  distanceKm: number;
  estimatedFarePhp: number;
  paymentMethod: string;
  status: string;
  assignedVehicleId: string | null;
  assignedDriverId: string | null;
  requestedAt: string;
}

@Injectable()
export class BookingsService {
  private readonly memoryBookings: BookingRecord[] = [];

  constructor(
    private readonly dbService: DatabaseService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listForUser(user: AuthUser): Promise<BookingRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(bookings)
        .where(eq(bookings.organizationId, user.organizationId))
        .orderBy(desc(bookings.requestedAt))
        .limit(100);
      return rows
        .filter(r => (user.role === 'passenger' ? r.passengerUserId === user.id : true))
        .map(r => ({
          id: r.id,
          organizationId: r.organizationId,
          passengerUserId: r.passengerUserId,
          passengerName: r.passengerName,
          pickup: r.pickup,
          dropoff: r.dropoff,
          distanceKm: r.distanceKm,
          estimatedFarePhp: r.estimatedFarePhp,
          paymentMethod: r.paymentMethod,
          status: r.status,
          assignedVehicleId: r.assignedVehicleId,
          assignedDriverId: r.assignedDriverId,
          requestedAt: r.requestedAt.toISOString(),
        }));
    }

    return this.memoryBookings.filter(b => {
      if (b.organizationId !== user.organizationId) return false;
      if (user.role === 'passenger') return b.passengerUserId === user.id;
      return true;
    });
  }

  async createBooking(user: AuthUser, dto: CreateBookingDto): Promise<BookingRecord> {
    const distanceKm =
      dto.distanceKm ??
      (dto.pickupLat !== undefined &&
      dto.pickupLng !== undefined &&
      dto.dropoffLat !== undefined &&
      dto.dropoffLng !== undefined
        ? Math.max(1, haversineKm(dto.pickupLat, dto.pickupLng, dto.dropoffLat, dto.dropoffLng))
        : 8);

    const estimatedFarePhp = estimateFarePhp(distanceKm);
    const id = `BK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const record: BookingRecord = {
      id,
      organizationId: user.organizationId,
      passengerUserId: user.id,
      passengerName: user.fullName,
      pickup: dto.pickup,
      dropoff: dto.dropoff,
      distanceKm,
      estimatedFarePhp,
      paymentMethod: dto.paymentMethod,
      status: 'pending',
      assignedVehicleId: null,
      assignedDriverId: dto.selectedDriverId || null,
      requestedAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(bookings).values({
        id: record.id,
        organizationId: record.organizationId,
        passengerUserId: record.passengerUserId,
        passengerName: record.passengerName,
        pickup: record.pickup,
        dropoff: record.dropoff,
        distanceKm: record.distanceKm,
        estimatedFarePhp: record.estimatedFarePhp,
        paymentMethod: record.paymentMethod,
        status: record.status,
        assignedDriverId: record.assignedDriverId,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      });
    } else {
      this.memoryBookings.unshift(record);
    }

    this.realtime.emitEvent(
      'booking.created',
      { booking: record },
      {
        organizationId: record.organizationId,
        passengerUserId: record.passengerUserId,
        driverId: record.assignedDriverId,
      },
    );

    return record;
  }

  findMemoryBooking(id: string, organizationId: string): BookingRecord | undefined {
    return this.memoryBookings.find(b => b.id === id && b.organizationId === organizationId);
  }
}

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @RequirePermission('bookings.read.own')
  async list(@Req() req: { user: AuthUser }) {
    return { bookings: await this.bookingsService.listForUser(req.user) };
  }

  @Post()
  @RequirePermission('bookings.create.own')
  async create(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(createBookingSchema)) dto: CreateBookingDto,
  ) {
    return { booking: await this.bookingsService.createBooking(req.user, dto) };
  }
}

@Module({
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
