import { WebSocketServer } from 'ws';
import { logger } from '../config/logger';
import { consumeWsTicket, verifyAccessToken } from '../middleware/auth';
import { getPubSubClients } from './cacheService';

const PUBSUB_CHANNEL = 'buktramco:ws:events';
const OPS_ROLES = new Set([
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

let wss = null;
let pubSubInitialized = false;
let nestGatewayBridge = null;
const clients = new Set<any>();

export function setRealtimeGatewayBridge(gateway) {
  nestGatewayBridge = gateway || null;
}

async function authenticateUpgrade(req) {
  const url = new URL(req.url || '/ws', 'http://localhost');

  // 1. Preferred: Single-use short-lived ticket (?ticket=...)
  const ticket = url.searchParams.get('ticket');
  if (ticket) {
    const meta = await consumeWsTicket(ticket);
    if (meta) return meta;
    return null;
  }

  // 2. Authorization header (Bearer token)
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  // 3. Backward-compatible query token (?token=...)
  const queryToken = url.searchParams.get('token');
  const token = bearer || queryToken;
  if (!token) return null;

  try {
    const user = await verifyAccessToken(token);
    return {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      driverId: user.driverId || null,
    };
  } catch {
    return null;
  }
}

function inferScope(event, payload: any = {}, explicitScope: any = {}) {
  const booking = payload.booking || null;
  const vehicle = payload.vehicle || null;
  const driver = payload.driver || null;
  return {
    organizationId:
      explicitScope.organizationId
      || payload.organizationId
      || booking?.organizationId
      || vehicle?.organizationId
      || driver?.organizationId
      || null,
    targetRole: explicitScope.targetRole || payload.targetRole || null,
    targetUserId: explicitScope.targetUserId || payload.targetUserId || null,
    driverId:
      explicitScope.driverId
      || payload.driverId
      || booking?.assignedDriverId
      || booking?.selectedDriverId
      || driver?.id
      || null,
    passengerUserId:
      explicitScope.passengerUserId
      || payload.passengerUserId
      || booking?.passengerUserId
      || null,
    event,
  };
}

function shouldDeliverToClient(clientMeta, scope) {
  if (!clientMeta || !clientMeta.userId) return false;

  // Super Admin has cross-cooperative visibility
  if (clientMeta.role === 'super_admin') return true;

  // Enforce tenant (organization) isolation
  if (scope.organizationId && clientMeta.organizationId && scope.organizationId !== clientMeta.organizationId) {
    return false;
  }

  // Direct user-targeted event
  if (scope.targetUserId) {
    return clientMeta.userId === scope.targetUserId;
  }

  // Explicit role-targeted event
  if (scope.targetRole && scope.targetRole !== 'all') {
    return clientMeta.role === scope.targetRole || clientMeta.role === 'cooperative_admin';
  }

  // Operations / staff roles receive org-scoped operational updates
  if (OPS_ROLES.has(clientMeta.role)) {
    return true;
  }

  // Passengers only receive their own booking events and global announcements/restores
  if (clientMeta.role === 'passenger') {
    if (scope.event === 'announcement.created' || scope.event === 'system.restored') return true;
    if (scope.passengerUserId) return scope.passengerUserId === clientMeta.userId;
    return false;
  }

  // Drivers receive their own assigned/selected bookings, driver availability, fleet telemetry, and announcements
  if (clientMeta.role === 'driver') {
    if (scope.event === 'announcement.created' || scope.event === 'system.restored') return true;
    if (scope.event === 'booking.created' && !scope.driverId) return true;
    if (scope.driverId && clientMeta.driverId) return scope.driverId === clientMeta.driverId;
    return false;
  }

  return false;
}

function deliverLocally(event, payload, scope) {
  if (!wss) return;
  const frame = JSON.stringify({
    event,
    payload,
    timestamp: new Date().toISOString(),
  });
  for (const client of clients) {
    if (client.readyState === 1 && shouldDeliverToClient(client.clientMeta, scope)) {
      client.send(frame);
    }
  }
}

function ensureRedisPubSub() {
  if (pubSubInitialized) return;
  const { sub } = getPubSubClients();
  if (!sub) return;
  pubSubInitialized = true;
  sub.subscribe(PUBSUB_CHANNEL).catch(err => {
    logger.warn({ err: err.message }, 'Failed to subscribe to Redis WS channel');
  });
  sub.on('message', (channel, rawMessage) => {
    if (channel !== PUBSUB_CHANNEL) return;
    try {
      const { event, payload, scope } = JSON.parse(rawMessage);
      deliverLocally(event, payload, scope);
    } catch {
      // Ignore malformed Pub/Sub message
    }
  });
}

export function initWebSocketHub(server) {
  wss = new WebSocketServer({ server, path: '/ws' });
  ensureRedisPubSub();

  wss.on('connection', async (ws, req) => {
    const clientMeta = await authenticateUpgrade(req);
    if (!clientMeta) {
      ws.close(4401, 'Authentication required for WebSocket connection.');
      return;
    }

    ws.clientMeta = {
      ...clientMeta,
      connectedAt: new Date().toISOString(),
    };
    clients.add(ws);

    ws.send(JSON.stringify({
      event: 'ws.connected',
      payload: {
        connectedClients: clients.size,
        role: clientMeta.role,
        organizationId: clientMeta.organizationId,
      },
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', raw => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'ping') {
          ws.send(JSON.stringify({ event: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch {
        // Ignore malformed client message
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  return wss;
}

export function broadcastEvent(event, payload = {}, explicitScope = {}) {
  const scope = inferScope(event, payload, explicitScope);
  if (nestGatewayBridge) {
    nestGatewayBridge.emitEvent(event, payload, scope);
    return;
  }
  const { pub } = getPubSubClients();
  if (pub && pub.status === 'ready') {
    pub.publish(PUBSUB_CHANNEL, JSON.stringify({ event, payload, scope })).catch(() => {
      deliverLocally(event, payload, scope);
    });
    return;
  }
  deliverLocally(event, payload, scope);
}

export function getWebSocketStats() {
  if (nestGatewayBridge) {
    return { enabled: true, ...nestGatewayBridge.getStats() };
  }
  const { pub } = getPubSubClients();
  return {
    enabled: Boolean(wss),
    connectedClients: clients.size,
    authEnforced: true,
    roomScoped: true,
    pubsubBackplane: Boolean(pub && pub.status === 'ready') ? 'redis' : 'in-process',
  };
}

export async function closeWebSocketHub() {
  if (!wss) return;
  for (const client of clients) {
    try {
      client.close(1001, 'Server shutting down');
    } catch {
      // ignore
    }
  }
  clients.clear();
  await new Promise(resolve => wss.close(resolve));
  wss = null;
  pubSubInitialized = false;
}
