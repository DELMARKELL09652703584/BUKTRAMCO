import crypto from 'node:crypto';
import { Body, Controller, Get, Injectable, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { desc, eq } from 'drizzle-orm';
import {
  createSupportTicketSchema,
  sosAlertSchema,
  type CreateSupportTicketDto,
  type SosAlertDto,
} from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { supportTickets } from '../../database/schema';
import { QueuesService } from '../../queues/queues.module';
import { RealtimeGateway } from '../../realtime/realtime.module';

export interface SupportTicketRecord {
  id: string;
  organizationId: string;
  requesterUserId: string | null;
  requesterName: string;
  requesterRole: string;
  bookingId: string | null;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  assignedToRole: string;
  createdAt: string;
}

@Injectable()
export class SupportService {
  private readonly memoryTickets: SupportTicketRecord[] = [];

  constructor(
    private readonly dbService: DatabaseService,
    private readonly realtime: RealtimeGateway,
    private readonly queues: QueuesService,
  ) {}

  async listTickets(user: AuthUser): Promise<SupportTicketRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.organizationId, user.organizationId))
        .orderBy(desc(supportTickets.createdAt))
        .limit(100);
      return rows
        .filter(r =>
          user.role === 'passenger' || user.role === 'driver'
            ? r.requesterUserId === user.id
            : true,
        )
        .map(r => ({
          id: r.id,
          organizationId: r.organizationId,
          requesterUserId: r.requesterUserId,
          requesterName: r.requesterName,
          requesterRole: r.requesterRole,
          bookingId: r.bookingId,
          category: r.category,
          priority: r.priority,
          subject: r.subject,
          description: r.description,
          status: r.status,
          assignedToRole: r.assignedToRole,
          createdAt: r.createdAt.toISOString(),
        }));
    }

    return this.memoryTickets.filter(t => {
      if (t.organizationId !== user.organizationId) return false;
      if (user.role === 'passenger' || user.role === 'driver') {
        return t.requesterUserId === user.id;
      }
      return true;
    });
  }

  async createTicket(user: AuthUser, dto: CreateSupportTicketDto): Promise<SupportTicketRecord> {
    const id = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: SupportTicketRecord = {
      id,
      organizationId: user.organizationId,
      requesterUserId: user.id,
      requesterName: user.fullName,
      requesterRole: user.role,
      bookingId: dto.bookingId || null,
      category: dto.category,
      priority: dto.priority,
      subject: dto.subject,
      description: dto.description,
      status: 'open',
      assignedToRole: 'customer_support',
      createdAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(supportTickets).values({
        id: record.id,
        organizationId: record.organizationId,
        requesterUserId: record.requesterUserId,
        requesterName: record.requesterName,
        requesterRole: record.requesterRole,
        bookingId: record.bookingId,
        category: record.category,
        priority: record.priority,
        subject: record.subject,
        description: record.description,
        status: record.status,
        assignedToRole: record.assignedToRole,
      });
    } else {
      this.memoryTickets.unshift(record);
    }

    this.realtime.emitEvent(
      'support.created',
      { ticket: record },
      { organizationId: user.organizationId, targetRole: 'customer_support' },
    );
    return record;
  }

  async triggerSos(user: AuthUser, dto: SosAlertDto): Promise<SupportTicketRecord> {
    const id = `SOS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: SupportTicketRecord = {
      id,
      organizationId: user.organizationId,
      requesterUserId: user.id,
      requesterName: user.fullName,
      requesterRole: user.role,
      bookingId: dto.bookingId || null,
      category: 'Emergency SOS',
      priority: 'urgent',
      subject: `EMERGENCY SOS — ${user.fullName}${dto.location ? ` (${dto.location})` : ''}`,
      description: dto.notes,
      status: 'escalated',
      assignedToRole: 'dispatch',
      createdAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(supportTickets).values({
        id: record.id,
        organizationId: record.organizationId,
        requesterUserId: record.requesterUserId,
        requesterName: record.requesterName,
        requesterRole: record.requesterRole,
        bookingId: record.bookingId,
        category: record.category,
        priority: record.priority,
        subject: record.subject,
        description: record.description,
        status: record.status,
        assignedToRole: record.assignedToRole,
      });
    } else {
      this.memoryTickets.unshift(record);
    }

    await this.queues.enqueueNotification('sos-escalation', {
      channel: 'push',
      message: record.subject,
    });

    this.realtime.emitEvent(
      'sos.alert',
      { ticket: record },
      { organizationId: user.organizationId, targetRole: 'dispatch' },
    );
    return record;
  }
}

@ApiTags('support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('tickets')
  async list(@Req() req: { user: AuthUser }) {
    return { tickets: await this.supportService.listTickets(req.user) };
  }

  @Post('tickets')
  async create(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(createSupportTicketSchema)) dto: CreateSupportTicketDto,
  ) {
    return { ticket: await this.supportService.createTicket(req.user, dto) };
  }

  @Post('sos')
  async sos(
    @Req() req: { user: AuthUser },
    @Body(new ZodValidationPipe(sosAlertSchema)) dto: SosAlertDto,
  ) {
    return { ticket: await this.supportService.triggerSos(req.user, dto) };
  }
}

@Module({
  controllers: [SupportController],
  providers: [SupportService],
})
export class SupportModule {}
