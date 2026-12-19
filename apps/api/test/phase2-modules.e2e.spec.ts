import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { INestApplication } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { GovernanceService } from '../src/modules/governance/governance.module';
import { QueuesService } from '../src/queues/queues.module';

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

async function api(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: opts.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const data = (await res.json()) as Record<string, any>;
  return { status: res.status, data };
}

test('Phase 2 NestJS + Drizzle modules: Fleet, Charging, Remittances, Support/SOS, Governance & BullMQ workers', async () => {
  const adminLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'admin@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const paxLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  assert.equal(paxLogin.status, 200);
  const paxToken = paxLogin.data.token;

  // 1. FleetModule: create & update EV status + RBAC guard
  const createdEv = await api('/api/v1/fleet/vehicles', {
    method: 'POST',
    token: adminToken,
    body: { plateNo: 'BUK-EV-202', model: 'BYD Atto 3', batteryPct: 92, rangeKm: 340 },
  });
  assert.equal(createdEv.status, 201);
  assert.equal(createdEv.data.vehicle.plateNo, 'BUK-EV-202');

  const forbiddenEv = await api('/api/v1/fleet/vehicles', {
    method: 'POST',
    token: paxToken,
    body: { plateNo: 'HACK-01', model: 'Unauthorized' },
  });
  assert.equal(forbiddenEv.status, 403);

  const patchedEv = await api(`/api/v1/fleet/vehicles/${createdEv.data.vehicle.id}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'charging', batteryPct: 45, rangeKm: 130 },
  });
  assert.equal(patchedEv.status, 200);
  assert.equal(patchedEv.data.vehicle.status, 'charging');

  // 2. ChargingModule: list stations & start charging session
  const stations = await api('/api/v1/charging/stations', { token: adminToken });
  assert.equal(stations.status, 200);
  assert.ok(stations.data.stations.length >= 1);

  const session = await api('/api/v1/charging/sessions', {
    method: 'POST',
    token: adminToken,
    body: {
      vehicleId: createdEv.data.vehicle.id,
      stationId: stations.data.stations[0].id,
      startBatteryPct: 45,
      notes: 'Fast DC top-up',
    },
  });
  assert.equal(session.status, 201);
  assert.equal(session.data.session.status, 'active');

  // 3. RemittancesModule: submit & verify remittance with variance calculation
  const rem = await api('/api/v1/remittances', {
    method: 'POST',
    token: adminToken,
    body: {
      driverId: 'DRV-01',
      driverName: 'Juan Dela Cruz',
      expectedCashPhp: 1500,
      submittedCashPhp: 1450,
    },
  });
  assert.equal(rem.status, 201);
  assert.equal(rem.data.remittance.variancePhp, -50);

  const verifiedRem = await api(`/api/v1/remittances/${rem.data.remittance.id}/verify`, {
    method: 'POST',
    token: adminToken,
  });
  assert.equal(verifiedRem.status, 201);
  assert.equal(verifiedRem.data.remittance.status, 'verified');

  // 4. SupportModule: passenger ticket + emergency SOS escalation
  const ticket = await api('/api/v1/support/tickets', {
    method: 'POST',
    token: paxToken,
    body: {
      category: 'Lost Item',
      priority: 'high',
      subject: 'Left umbrella in EV-01',
      description: 'Left a blue umbrella on the back seat after dropoff at Valencia Plaza.',
    },
  });
  assert.equal(ticket.status, 201);
  assert.equal(ticket.data.ticket.status, 'open');

  const sos = await api('/api/v1/support/sos', {
    method: 'POST',
    token: paxToken,
    body: { location: 'Sayre Highway Km 14', notes: 'Need immediate dispatch assistance' },
  });
  assert.equal(sos.status, 201);
  assert.equal(sos.data.ticket.status, 'escalated');
  assert.equal(sos.data.ticket.priority, 'urgent');

  // 5. GovernanceModule: append-only paginated audit logs
  const governanceService = app.get(GovernanceService);
  await governanceService.appendAuditLog({
    organizationId: 'ORG-001',
    actorUserId: adminLogin.data.user.id,
    actorName: adminLogin.data.user.fullName,
    actorRole: 'cooperative_admin',
    action: 'fleet.vehicle_created',
    entityType: 'vehicle',
    entityId: createdEv.data.vehicle.id,
  });

  const auditRes = await api('/api/v1/governance/audit-logs?limit=10&offset=0', { token: adminToken });
  assert.equal(auditRes.status, 200);
  assert.ok(auditRes.data.auditLogs.length >= 1);

  const settingsRes = await api('/api/v1/governance/settings', { token: adminToken });
  assert.equal(settingsRes.status, 200);
  assert.equal(settingsRes.data.governance.auditLogsImmutable, true);

  // 6. BullMQ Worker Processors (telemetry flush & notification delivery)
  const queuesService = app.get(QueuesService);
  const gpsResult = await queuesService.processTelemetryJob({
    organizationId: 'ORG-001',
    vehicleId: 'EV-01',
    driverId: 'DRV-01',
    lat: 7.9064,
    lng: 125.0942,
    speedKph: 40,
    batteryPct: 82,
  });
  assert.ok(gpsResult.id.startsWith('GPS-'));

  const notifResult = await queuesService.processNotificationJob({
    channel: 'push',
    message: 'EV-01 assigned to your trip',
  });
  assert.equal(notifResult.delivered, true);
  assert.equal(queuesService.getStats().processedTelemetryCount, 1);
  assert.equal(queuesService.getStats().processedNotificationsCount, 1);
});
