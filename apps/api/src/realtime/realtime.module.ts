import { Global, Injectable, Module, OnModuleInit } from '@nestjs/common';
import { WebSocketGateway, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import jwt from 'jsonwebtoken';
import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import type { AppRole } from '@buktramco/types';
import { loadEnv } from '../config/env';
import { REVOKED_TOKEN_PREFIX } from '../common/guards/jwt-auth.guard';
import { RedisService } from '../redis/redis.module';

export const WS_TICKET_PREFIX = 'auth:ws-ticket:';
const PUBSUB_CHANNEL = 'buktramco:nest:ws';
const OPS_ROLES = new Set<AppRole>([
  'super_admin',
  'system_admin',
  'cooperative_admin',
  'operations_manager',
  'management',
  'dispatch',
  'finance',
  'fleet_maintenance',
  'customer_support',
  'executive_viewer',
]);

interface ClientMeta {
  userId: string;
  role: AppRole;
  organizationId: string;
  driverId: string | null;
}

export interface BroadcastScope {
  organizationId?: string | null;
  targetRole?: AppRole | 'all' | null;
  targetUserId?: string | null;
  driverId?: string | null;
  passengerUserId?: string | null;
}

interface AuthedSocket extends WebSocket {
  clientMeta?: ClientMeta;
}

@WebSocketGateway({ path: '/ws' })
@Injectable()
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
  private readonly clients = new Set<AuthedSocket>();

  constructor(private readonly redis: RedisService) {}

  onModuleInit(): void {
    const { sub } = this.redis.getPubSub();
    if (!sub) return;
    sub.subscribe(PUBSUB_CHANNEL).catch(() => {});
    sub.on('message', (channel, raw) => {
      if (channel !== PUBSUB_CHANNEL) return;
      try {
        const { event, payload, scope } = JSON.parse(raw);
        this.deliverLocally(event, payload, scope);
      } catch {
        // Ignore malformed Pub/Sub frame
      }
    });
  }

  async handleConnection(client: AuthedSocket, req: IncomingMessage): Promise<void> {
    const meta = await this.authenticate(req);
    if (!meta) {
      client.close(4401, 'Authentication required for WebSocket connection.');
      return;
    }
    client.clientMeta = meta;
    this.clients.add(client);
    client.send(
      JSON.stringify({
        event: 'ws.connected',
        payload: { role: meta.role, organizationId: meta.organizationId },
        timestamp: new Date().toISOString(),
      }),
    );
  }

  handleDisconnect(client: AuthedSocket): void {
    this.clients.delete(client);
  }

  emitEvent(event: string, payload: Record<string, unknown>, scope: BroadcastScope = {}): void {
    const { pub } = this.redis.getPubSub();
    if (pub && pub.status === 'ready') {
      pub.publish(PUBSUB_CHANNEL, JSON.stringify({ event, payload, scope })).catch(() => {
        this.deliverLocally(event, payload, scope);
      });
      return;
    }
    this.deliverLocally(event, payload, scope);
  }

  getStats() {
    const { pub } = this.redis.getPubSub();
    return {
      connectedClients: this.clients.size,
      authEnforced: true,
      roomScoped: true,
      pubsubBackplane: pub && pub.status === 'ready' ? 'redis' : 'in-process',
    };
  }

  private async authenticate(req: IncomingMessage): Promise<ClientMeta | null> {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const ticket = url.searchParams.get('ticket');
    if (ticket) {
      const meta = await this.redis.getJson<ClientMeta>(`${WS_TICKET_PREFIX}${ticket}`);
      if (!meta) return null;
      await this.redis.del(`${WS_TICKET_PREFIX}${ticket}`);
      return meta;
    }

    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = bearer || url.searchParams.get('token') || '';
    if (!token) return null;

    try {
      const env = loadEnv();
      const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
      if (payload.typ && payload.typ !== 'access') return null;
      if (payload.jti) {
        const revoked = await this.redis.getJson(`${REVOKED_TOKEN_PREFIX}${payload.jti}`);
        if (revoked) return null;
      }
      return {
        userId: String(payload.sub),
        role: payload.role as AppRole,
        organizationId: String(payload.organizationId || 'ORG-001'),
        driverId: payload.driverId ? String(payload.driverId) : null,
      };
    } catch {
      return null;
    }
  }

  private shouldDeliver(meta: ClientMeta | undefined, event: string, scope: BroadcastScope): boolean {
    if (!meta) return false;
    if (meta.role === 'super_admin') return true;
    if (scope.organizationId && meta.organizationId !== scope.organizationId) return false;
    if (scope.targetUserId) return meta.userId === scope.targetUserId;
    if (scope.targetRole && scope.targetRole !== 'all') {
      return meta.role === scope.targetRole || meta.role === 'cooperative_admin';
    }
    if (OPS_ROLES.has(meta.role)) return true;
    if (meta.role === 'passenger') {
      return Boolean(scope.passengerUserId && scope.passengerUserId === meta.userId);
    }
    if (meta.role === 'driver') {
      if (event === 'booking.created' && !scope.driverId) return true;
      return Boolean(scope.driverId && meta.driverId && scope.driverId === meta.driverId);
    }
    return false;
  }

  private deliverLocally(event: string, payload: Record<string, unknown>, scope: BroadcastScope): void {
    const frame = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
    for (const client of this.clients) {
      if (client.readyState === 1 && this.shouldDeliver(client.clientMeta, event, scope)) {
        client.send(frame);
      }
    }
  }
}

@Global()
@Module({
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
