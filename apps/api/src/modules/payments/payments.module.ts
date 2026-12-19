import crypto from 'node:crypto';
import {
  Controller,
  HttpCode,
  Module,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { eq } from 'drizzle-orm';
import { loadEnv } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { payments } from '../../database/schema';
import { RedisService } from '../../redis/redis.module';

function timingSafeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex.trim(), 'utf8');
  const b = Buffer.from(bHex.trim(), 'utf8');
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly dbService: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  @Post('webhooks/gateway')
  @HttpCode(200)
  async handleGatewayWebhook(@Req() req: RawBodyRequest<Request>) {
    const env = loadEnv();
    const provider = String(req.headers['x-gateway-provider'] || req.body?.provider || 'paymongo').toLowerCase();
    const secret = provider === 'maya' ? env.mayaWebhookSecret : env.paymongoWebhookSecret;
    if (!secret) {
      throw new ServiceUnavailableException(
        `Phase II ${provider} gateway is not enabled. Configure ${provider.toUpperCase()}_WEBHOOK_SECRET.`,
      );
    }

    const rawPayload = Buffer.isBuffer(req.rawBody)
      ? req.rawBody.toString('utf8')
      : JSON.stringify(req.body || {});

    const directSig = String(req.headers['x-webhook-signature'] || '').trim();
    const paymongoSig = String(req.headers['paymongo-signature'] || '').trim();
    let verified = false;

    if (directSig) {
      const expected = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
      verified = timingSafeEqualHex(directSig, expected);
    } else if (paymongoSig) {
      const parts = Object.fromEntries(paymongoSig.split(',').map(kv => kv.trim().split('=')));
      const ts = Number(parts.t);
      const nowSec = Math.floor(Date.now() / 1000);
      if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > env.webhookReplayWindowSec) {
        throw new UnauthorizedException('Webhook signature timestamp outside allowed replay window.');
      }
      const sigPart = parts.li || parts.te || '';
      const expected = crypto.createHmac('sha256', secret).update(`${parts.t}.${rawPayload}`).digest('hex');
      verified = timingSafeEqualHex(sigPart, expected);
    }

    if (!verified) {
      throw new UnauthorizedException('Invalid signed webhook signature.');
    }

    const eventId = String(req.body?.eventId || `EVT-${Date.now()}`);
    const paymentId = String(req.body?.paymentId || '');
    const idempotencyKey = `webhook:event:${provider}:${eventId}`;
    const alreadyProcessed = await this.redis.getJson(idempotencyKey);
    if (alreadyProcessed) {
      return { received: true, duplicate: true, eventId };
    }

    if (this.dbService.db && paymentId) {
      await this.dbService.db
        .update(payments)
        .set({
          status: 'reconciled',
          paymentPhase: 'phase2_gateway',
          gatewayProvider: provider,
          gatewayEventId: eventId,
          verifiedBy: `${provider} webhook`,
        })
        .where(eq(payments.id, paymentId));
    }

    await this.redis.setJson(idempotencyKey, { processedAt: new Date().toISOString() }, 86_400);
    return { received: true, duplicate: false, provider, eventId };
  }
}

@Module({
  controllers: [PaymentsController],
})
export class PaymentsModule {}
