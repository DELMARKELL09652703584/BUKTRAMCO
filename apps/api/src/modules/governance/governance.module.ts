import crypto from 'node:crypto';
import { Controller, Get, Injectable, Module, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { desc, eq } from 'drizzle-orm';
import { paginationQuerySchema, type PaginationQueryDto } from '@buktramco/schemas';
import type { AuthUser } from '@buktramco/types';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DatabaseService } from '../../database/database.service';
import { auditLogs, governanceSettings } from '../../database/schema';

export interface AuditLogRecord {
  id: string;
  organizationId: string;
  actorUserId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

/**
 * Append-only Audit Log & Governance Service (RA 10173 compliant).
 * Exposes NO update or delete methods.
 */
@Injectable()
export class GovernanceService {
  private readonly memoryAuditLogs: AuditLogRecord[] = [];

  constructor(private readonly dbService: DatabaseService) {}

  async appendAuditLog(params: {
    organizationId: string;
    actorUserId?: string | null;
    actorName: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
  }): Promise<AuditLogRecord> {
    const id = `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const record: AuditLogRecord = {
      id,
      organizationId: params.organizationId,
      actorUserId: params.actorUserId || null,
      actorName: params.actorName,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId || null,
      details: params.details || {},
      createdAt: new Date().toISOString(),
    };

    if (this.dbService.db) {
      await this.dbService.db.insert(auditLogs).values({
        id: record.id,
        organizationId: record.organizationId,
        actorUserId: record.actorUserId,
        actorName: record.actorName,
        actorRole: record.actorRole,
        action: record.action,
        entityType: record.entityType,
        entityId: record.entityId,
        detailsJson: record.details,
      });
    } else {
      this.memoryAuditLogs.unshift(record);
    }
    return record;
  }

  async listAuditLogs(organizationId: string, query: PaginationQueryDto): Promise<AuditLogRecord[]> {
    if (this.dbService.db) {
      const rows = await this.dbService.db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.organizationId, organizationId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(query.limit)
        .offset(query.offset);
      return rows.map(r => ({
        id: r.id,
        organizationId: r.organizationId,
        actorUserId: r.actorUserId,
        actorName: r.actorName,
        actorRole: r.actorRole,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        details: (r.detailsJson || {}) as Record<string, unknown>,
        createdAt: r.createdAt.toISOString(),
      }));
    }

    return this.memoryAuditLogs
      .filter(a => a.organizationId === organizationId)
      .slice(query.offset, query.offset + query.limit);
  }

  async getSettings(organizationId: string) {
    if (this.dbService.db) {
      const [row] = await this.dbService.db
        .select()
        .from(governanceSettings)
        .where(eq(governanceSettings.organizationId, organizationId))
        .limit(1);
      if (row) return row;
    }
    return {
      organizationId,
      phase2Approved: false,
      ra10173RetentionDays: 365,
      auditLogsImmutable: true,
    };
  }
}

@ApiTags('governance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('governance')
export class GovernanceController {
  constructor(private readonly governanceService: GovernanceService) {}

  @Get('audit-logs')
  @RequirePermission('audit.read.own')
  async listAuditLogs(
    @Req() req: { user: AuthUser },
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: PaginationQueryDto,
  ) {
    const logs = await this.governanceService.listAuditLogs(req.user.organizationId, query);
    return { auditLogs: logs, limit: query.limit, offset: query.offset };
  }

  @Get('settings')
  @RequirePermission('audit.read.own')
  async settings(@Req() req: { user: AuthUser }) {
    return { governance: await this.governanceService.getSettings(req.user.organizationId) };
  }
}

@Module({
  controllers: [GovernanceController],
  providers: [GovernanceService],
  exports: [GovernanceService],
})
export class GovernanceModule {}
