import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

let wss = null;
const clients = new Set();

export function initWebSocketHub(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    let clientMeta = { role: 'guest', organizationId: 'ORG-001', connectedAt: new Date().toISOString() };
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token');
      if (token) {
        const decoded = jwt.verify(token, env.jwtSecret);
        clientMeta = {
          userId: decoded.sub,
          role: decoded.role,
          organizationId: decoded.organizationId,
          connectedAt: new Date().toISOString(),
        };
      }
    } catch {
      // Allow anonymous listener for demo health; scoped data still goes through RBAC REST
    }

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

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  return wss;
}

export function broadcastEvent(event, payload = {}) {
  if (!wss) return;
  const frame = JSON.stringify({
    event,
    payload,
    timestamp: new Date().toISOString(),
  });
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}

export function getWebSocketStats() {
  return {
    enabled: Boolean(wss),
    connectedClients: clients.size,
  };
}
