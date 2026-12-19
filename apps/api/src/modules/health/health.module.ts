import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '../../database/database.service';
import { QueuesService } from '../../queues/queues.module';
import { RealtimeGateway } from '../../realtime/realtime.module';
import { RedisService } from '../../redis/redis.module';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly queues: QueuesService,
    private readonly ws: RealtimeGateway,
  ) {}

  @Get()
  getHealth() {
    return {
      ok: true,
      service: 'buktramco-nestjs-api',
      framework: 'NestJS + TypeScript + Drizzle ORM + Redis + BullMQ',
      database: this.db.isConnected ? 'postgresql-drizzle' : 'in-memory-fallback',
      redis: this.redis.isReady ? 'connected' : this.redis.isConfigured ? 'fallback-memory' : 'in-memory-ttl',
      bullmq: this.queues.enabled ? 'enabled' : 'disabled-no-redis',
      websocket: this.ws.getStats(),
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
