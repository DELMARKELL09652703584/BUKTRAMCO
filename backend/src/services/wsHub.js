import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { readAccount } from './store.js';
import { sessionIsCurrent } from './session.js';
import { env, originAllowed } from '../config/env.js';

let wss = null;
const clients = new Set();

export function initWebSocketHub(server) {
  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

  wss.on('connection', async (ws, req) => {
    ws.on('error', () => ws.terminate());
    if (!originAllowed(req.headers.origin)) return ws.close(1008, 'Origin not permitted');
    if (env.nodeEnv === 'production' && !req.socket.encrypted && req.headers['x-forwarded-proto'] !== 'https') {
      return ws.close(1008, 'Secure connection required');
    }
    let clientMeta = { role: 'guest', organizationId: 'ORG-001', connectedAt: new Date().toISOString() };
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = req.headers['sec-websocket-protocol']?.split(',')[1]?.trim() || (env.nodeEnv !== 'production' && url.searchParams.get('token'));
      if (token) {
        const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
        const account = await readAccount(decoded.sub);
        if (!sessionIsCurrent(account, decoded)) return ws.close(1008, 'Sign in required');
        ws.sessionClaims = decoded;
        clientMeta = {
          userId: decoded.sub, driverId: decoded.driverId, expires: decoded.exp,
          role: decoded.role,
          organizationId: decoded.organizationId,
          connectedAt: new Date().toISOString(),
        };
      }
    } catch {
      // The authorization check below rejects invalid and missing sessions.
    }

    if (ws.readyState !== 1) return;
    if (!clientMeta.userId) return ws.close(1008, 'Sign in required');
    ws.clientMeta = clientMeta;
    clients.add(ws);

    ws.send(JSON.stringify({
      event: 'ws.connected',
      payload: { connectedClients: clients.size, role: clientMeta.role },
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', raw => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'ping') {
          ws.send(JSON.stringify({ event: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch {
        // ignore malformed ping
      }
    });

    const expiry = setTimeout(() => ws.close(1008, 'Session expired'), clientMeta.expires * 1000 - Date.now());
    ws.on('close', () => {
      clearTimeout(expiry);
      clients.delete(ws);
    });
  });

  return wss;
}

export function closeRevokedSessions(users) {
  if (!clients.size) return;
  const byId = new Map(users.map(user => [user.id, user]));
  for (const ws of clients) {
    if (!sessionIsCurrent(byId.get(ws.clientMeta.userId), ws.sessionClaims)) ws.close(1008, 'Session changed');
  }
}

export function broadcastEvent(event, payload = {}) {
  if (!wss) return;
  const entity = payload.booking || payload.unit || payload.driver || payload;
  for (const client of clients) {
    const actor = client.clientMeta;
    if (client.readyState !== 1 || actor.expires * 1000 <= Date.now()) continue;
    if (entity.organizationId && entity.organizationId !== actor.organizationId) continue;
    if (payload.targetUserId && payload.targetUserId !== actor.userId) continue;
    if (payload.targetRole && !['all', actor.role].includes(payload.targetRole)) continue;
    if (payload.booking && actor.role === 'driver' && ![entity.driverId, entity.selectedDriverId].includes(actor.driverId)) continue;
    if (payload.booking && actor.role === 'passenger' && entity.passengerUserId !== actor.userId) continue;
    // The REST bootstrap is authoritative. Socket messages only invalidate views.
    const hint = payload.booking ? { id: entity.id, status: entity.status, driverId: entity.driverId } : {};
    client.send(JSON.stringify({ event, payload: hint, timestamp: new Date().toISOString() }));
  }
}

export function getWebSocketStats() {
  return {
    enabled: Boolean(wss),
    connectedClients: clients.size,
  };
}
