import 'reflect-metadata';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { INestApplication } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import { Test } from '@nestjs/testing';
import WebSocket from 'ws';
import { AppModule } from '../src/app.module';

let app: INestApplication;
let baseUrl: string;
let wsUrl: string;

test.before(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleRef.createNestApplication({ rawBody: true });
  app.useWebSocketAdapter(new WsAdapter(app));
  app.setGlobalPrefix('api/v1');
  await app.listen(0, '127.0.0.1');

  const url = await app.getUrl();
  baseUrl = url.replace('[::1]', '127.0.0.1');
  wsUrl = `${baseUrl.replace('http://', 'ws://')}/ws`;
});

test.after(async () => {
  if (app) await app.close();
});

async function api(
  path: string,
  opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {},
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: opts.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      ...(opts.headers || {}),
    },
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const data = (await res.json()) as Record<string, any>;
  return { status: res.status, data };
}

test('NestJS health, auth refresh rotation, logout revocation, and RBAC dispatch workflow', async () => {
  const health = await api('/api/v1/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  assert.equal(health.data.service, 'buktramco-nestjs-api');

  // Passenger login
  const paxLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  assert.equal(paxLogin.status, 200);
  assert.ok(paxLogin.data.token);
  assert.ok(paxLogin.data.refreshToken);

  // Passenger creates booking (Zod validation + shared fare estimator)
  const bookingRes = await api('/api/v1/bookings', {
    method: 'POST',
    token: paxLogin.data.token,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Malaybalay Public Market',
      distanceKm: 14,
      paymentMethod: 'QR Ph',
    },
  });
  assert.equal(bookingRes.status, 201);
  assert.equal(bookingRes.data.booking.estimatedFarePhp, 260);
  const bookingId = bookingRes.data.booking.id;

  // RBAC: Passenger is forbidden from dispatch assignment
  const forbiddenDispatch = await api('/api/v1/dispatch/assign', {
    method: 'POST',
    token: paxLogin.data.token,
    body: { bookingId, vehicleId: 'EV-01', driverId: 'DRV-01', tripDistanceKm: 14 },
  });
  assert.equal(forbiddenDispatch.status, 403);

  // Dispatch assigns EV-01 and passes EV Range Guard
  const dispLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'dispatch@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(dispLogin.status, 200);

  const assignRes = await api('/api/v1/dispatch/assign', {
    method: 'POST',
    token: dispLogin.data.token,
    body: { bookingId, vehicleId: 'EV-01', driverId: 'DRV-01', tripDistanceKm: 14 },
  });
  assert.equal(assignRes.status, 201);
  assert.equal(assignRes.data.booking.status, 'driver_assigned');
  assert.equal(assignRes.data.rangeGuard.allowed, true);

  // Refresh rotation & logout revocation
  const refreshed = await api('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken: paxLogin.data.refreshToken },
  });
  assert.equal(refreshed.status, 200);
  assert.notEqual(refreshed.data.refreshToken, paxLogin.data.refreshToken);

  const logout = await api('/api/v1/auth/logout', {
    method: 'POST',
    token: refreshed.data.token,
    body: { refreshToken: refreshed.data.refreshToken },
  });
  assert.equal(logout.status, 200);

  const afterLogout = await api('/api/v1/auth/me', { token: refreshed.data.token });
  assert.equal(afterLogout.status, 401);
});

test('NestJS Redis GEO telemetry, authenticated WS gateway, and raw-body payment webhook', async () => {
  // Driver sends GPS ping -> Dispatch queries nearby EVs
  const drvLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'driver1@buktramco.ph', password: 'buktramco2026' },
  });
  const dispLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'dispatch@buktramco.ph', password: 'buktramco2026' },
  });

  const pingRes = await api('/api/v1/telemetry/ping', {
    method: 'POST',
    token: drvLogin.data.token,
    body: { vehicleId: 'EV-01', lat: 7.9064, lng: 125.0942, speedKph: 32, batteryPct: 84 },
  });
  assert.equal(pingRes.status, 201);

  const nearbyRes = await api('/api/v1/telemetry/nearby?lat=7.9065&lng=125.0943&radiusKm=5', {
    token: dispLogin.data.token,
  });
  assert.equal(nearbyRes.status, 200);
  assert.equal(nearbyRes.data.vehicles[0].vehicleId, 'EV-01');

  // Unauthenticated WS rejected with 4401
  const anonClose = await new Promise<number>(resolve => {
    const ws = new WebSocket(wsUrl);
    ws.on('close', code => resolve(code));
  });
  assert.equal(anonClose, 4401);

  // Authenticated WS via one-time ticket
  const ticketRes = await api('/api/v1/auth/ws-ticket', {
    method: 'POST',
    token: dispLogin.data.token,
  });
  assert.equal(ticketRes.status, 200);
  const ws = new WebSocket(`${wsUrl}?ticket=${encodeURIComponent(ticketRes.data.ticket)}`);
  const connectedMsg = await new Promise<Record<string, any>>((resolve, reject) => {
    ws.on('message', raw => resolve(JSON.parse(raw.toString())));
    ws.on('error', reject);
  });
  assert.equal(connectedMsg.event, 'ws.connected');
  ws.close();

  // Signed webhook with replay protection + idempotency
  const prevSecret = process.env.PAYMONGO_WEBHOOK_SECRET;
  try {
    process.env.PAYMONGO_WEBHOOK_SECRET = 'whsec_nest_test_secret_1234567890';
    const rawBody = JSON.stringify({ paymentId: 'PAY-01', eventId: 'evt_nest_001' });
    const nowSec = Math.floor(Date.now() / 1000);
    const sig = crypto
      .createHmac('sha256', process.env.PAYMONGO_WEBHOOK_SECRET)
      .update(`${nowSec}.${rawBody}`)
      .digest('hex');

    const okRes = await fetch(`${baseUrl}/api/v1/payments/webhooks/gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${nowSec},li=${sig}`,
      },
      body: rawBody,
    });
    assert.equal(okRes.status, 200);
    const okData = (await okRes.json()) as Record<string, any>;
    assert.equal(okData.duplicate, false);

    // Duplicate event is idempotent
    const dupRes = await fetch(`${baseUrl}/api/v1/payments/webhooks/gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${nowSec},li=${sig}`,
      },
      body: rawBody,
    });
    assert.equal(dupRes.status, 200);
    const dupData = (await dupRes.json()) as Record<string, any>;
    assert.equal(dupData.duplicate, true);
  } finally {
    if (prevSecret === undefined) delete process.env.PAYMONGO_WEBHOOK_SECRET;
    else process.env.PAYMONGO_WEBHOOK_SECRET = prevSecret;
  }
});
