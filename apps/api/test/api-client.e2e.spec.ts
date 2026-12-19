import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { INestApplication } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import { Test } from '@nestjs/testing';
import WebSocket from 'ws';
import { BuktramcoApiClient, MemoryTokenStorage } from '@buktramco/api-client';
import { AppModule } from '../src/app.module';

let app: INestApplication;
let baseUrl: string;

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
});

test.after(async () => {
  if (app) await app.close();
});

test('@buktramco/api-client handles login, automatic 401 refresh rotation, WS ticket auth, booking, SOS, and telemetry', async () => {
  const storage = new MemoryTokenStorage();
  const client = new BuktramcoApiClient({ baseUrl, storage });

  // 1. Passenger login
  const auth = await client.login({
    email: 'alex.santos@passenger.ph',
    password: 'buktramco2026',
  });
  assert.equal(auth.user.role, 'passenger');
  assert.ok(await storage.getAccessToken());
  assert.ok(await storage.getRefreshToken());

  // 2. Simulate an expired/corrupted access token -> client auto-refreshes using refreshToken!
  const originalRefresh = await storage.getRefreshToken();
  await storage.setTokens('expired-invalid-token', originalRefresh);
  const meAfterRefresh = await client.me();
  assert.equal(meAfterRefresh.user.email, 'alex.santos@passenger.ph');
  assert.notEqual(await storage.getRefreshToken(), originalRefresh);

  // 3. Authenticated WebSocket via single-use ticket
  const wsUrl = await client.buildAuthenticatedWsUrl();
  assert.ok(wsUrl.includes('/ws?ticket='));
  const ws = new WebSocket(wsUrl);
  const msg = await new Promise<Record<string, any>>((resolve, reject) => {
    ws.on('message', raw => resolve(JSON.parse(raw.toString())));
    ws.on('error', reject);
  });
  assert.equal(msg.event, 'ws.connected');
  ws.close();

  // 4. Booking & SOS from mobile client
  const booking = await client.createBooking({
    pickup: 'Valencia City Plaza',
    dropoff: 'CMU Musuan',
    distanceKm: 10,
    paymentMethod: 'QR Ph',
  });
  assert.equal(booking.booking.estimatedFarePhp, 200);

  const sos = await client.triggerSos({
    location: 'Valencia City',
    notes: 'Mobile client E2E SOS test',
  });
  assert.equal(sos.ticket.status, 'escalated');

  // 5. Logout revokes tokens cleanly
  await client.logout();
  assert.equal(await storage.getAccessToken(), null);

  // 6. Driver telemetry ping from mobile client
  const drvClient = new BuktramcoApiClient({ baseUrl });
  await drvClient.login({
    email: 'driver1@buktramco.ph',
    password: 'buktramco2026',
  });
  const ping = await drvClient.sendTelemetryPing({
    vehicleId: 'EV-01',
    lat: 7.9064,
    lng: 125.0942,
    speedKph: 35,
    batteryPct: 86,
  });
  assert.equal(ping.ok, true);
});
