import crypto from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { and, desc, eq } from 'drizzle-orm';
import { createRemittanceSchema, type CreateRemittanceDto } from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { remittances } from '../../database/schema';
import { RealtimeGateway } from '../../realtime/realtime.module';

export interface RemittanceRecord {
  id: string;
  organizationId: string;
  driverId: string;
  driverName: string;
  expectedCashPhp: number;
  submittedCashPhp: number;
  variancePhp: number;
  status: string;
  verifiedBy: string | null;
  notes: string | null;
  createdAt: string;
}

@Injectable()
export class RemittancesService {
  private readonly memoryRemittances: RemittanceRecord[] = [];

  constructor(
    private readonly dbService: DatabaseService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async list(user: AuthUser): Promise<RemittanceRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(remittances)
        .where(eq(remittances.organizationId, user.organizationId))
        .orderBy(desc(remittances.createdAt))
        .limit(100);
      return rows
        .filter(r => (user.role === 'driver' ? r.driverId === user.driverId : true))
        .map(r => ({
          id: r.id,
          organizationId: r.organizationId,
          driverId: r.driverId,
          driverName: r.driverName,
          expectedCashPhp: r.expectedCashPhp,
          submittedCashPhp: r.submittedCashPhp,
          variancePhp: r.variancePhp,
          status: r.status,
          verifiedBy: r.verifiedBy,
          notes: r.notes,
          createdAt: r.createdAt.toISOString(),
        }));
    }

    return this.memoryRemittances.filter(r => {
      if (r.organizationId !== user.organizationId) return false;
      if (user.role === 'driver') return r.driverId === user.driverId;
      return true;
    });
  }

  async create(user: AuthUser, dto: CreateRemittanceDto): Promise<RemittanceRecord> {
    const id = `REM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const variancePhp = dto.submittedCashPhp - dto.expectedCashPhp;
    const record: RemittanceRecord = {
      id,
      organizationId: user.organizationId,
      driverId: dto.driverId,
      driverName: dto.driverName,
      expectedCashPhp: dto.expectedCashPhp,
      submittedCashPhp: dto.submittedCashPhp,
      variancePhp,
      status: 'pending',
      verifiedBy: null,
      notes: dto.notes || null,
      createdAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(remittances).values({
        id: record.id,
        organizationId: record.organizationId,
        driverId: record.driverId,
        driverName: record.driverName,
        expectedCashPhp: record.expectedCashPhp,
        submittedCashPhp: record.submittedCashPhp,
        variancePhp: record.variancePhp,
        status: record.status,
        notes: record.notes,
      });
    } else {
      this.memoryRemittances.unshift(record);
    }

    this.realtime.emitEvent(
      'remittance.submitted',
      { remittance: record },
      { organizationId: user.organizationId, targetRole: 'finance' },
    );
    return record;
  }

  async verify(user: AuthUser, remittanceId: string): Promise<RemittanceRecord> {
    if (this.dbService.db) {
      const [updated] = await this.dbService.db
        .update(remittances)
        .set({ status: 'verified', verifiedBy: user.fullName })
        .where(and(eq(remittances.id, remittanceId), eq(remittances.organizationId, user.organizationId)))
        .returning();
      if (!updated) throw new NotFoundException('Remittance record not found.');
      return {
        id: updated.id,
        organizationId: updated.organizationId,
        driverId: updated.driverId,
        driverName: updated.driverName,
        expectedCashPhp: updated.expectedCashPhp,
        submittedCashPhp: updated.submittedCashPhp,
        variancePhp: updated.variancePhp,
        status: updated.status,
        verifiedBy: updated.verifiedBy,
        notes: updated.notes,
        createdAt: updated.createdAt.toISOString(),
      };
    }

    const found = this.memoryRemittances.find(
      r => r.id === remittanceId && r.organizationId === user.organizationId,
    );
    if (!found) throw new NotFoundException('Remittance record not found.');
    found.status = 'verified';
    found.verifiedBy = user.fullName;
    return found;
  }
}

@ApiTags('remittances')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('remittances')
export class RemittancesController {
  constructor(private readonly remittancesService: RemittancesService) {}

  @Get()
  @RequirePermission('payments.read.own')
  async list(@Req() req: { user: AuthUser }) {
    return { remittances: await this.remittancesService.list(req.user) };
  }

  @Post()
  @RequirePermission('payments.read.own')
  async create(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(createRemittanceSchema)) dto: CreateRemittanceDto,
  ) {
    return { remittance: await this.remittancesService.create(req.user, dto) };
  }

  @Post(':id/verify')
  @RequirePermission('payments.reconcile.own')
  async verify(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return { remittance: await this.remittancesService.verify(req.user, id) };
  }
}

@Module({
  controllers: [RemittancesController],
  providers: [RemittancesService],
})
export class RemittancesModule {}
