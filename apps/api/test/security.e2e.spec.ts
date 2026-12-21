import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import WebSocket from 'ws';
import { createBuktramcoNestApp } from '../src/app.factory';
import { env, validateProductionEnv } from '../src/operations/config/env';
import { geoSearchNearbyVehicles, geoUpdateVehicle } from '../src/operations/services/cacheService';
import { resetLocalDemoState } from '../src/operations/services/store';
import { broadcastEvent, closeWebSocketHub } from '../src/operations/services/wsHub';

let app;
let baseUrl;
let wsUrl;

test.before(async () => {
  await resetLocalDemoState();
  app = await createBuktramcoNestApp();
  await app.listen(0, '127.0.0.1');
  const url = await app.getUrl();
  baseUrl = url.replace('[::1]', '127.0.0.1');
  wsUrl = `${baseUrl.replace('http://', 'ws://')}/ws`;
});

test.after(async () => {
  await closeWebSocketHub();
  if (app) await app.close();
  await resetLocalDemoState();
});

async function api(path: string, { method = 'GET', token, body, headers = {} }: { method?: string; token?: string; body?: any; headers?: Record<string, string> } = {}): Promise<{ status: number; data: any }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Production env validation fails fast on weak JWT_SECRET and passes on strong secret', () => {
  assert.throws(
    () => validateProductionEnv({ isProduction: true, jwtSecret: 'buktramco-dev-secret-change-in-production' }),
    /FATAL: JWT_SECRET/,
  );
  assert.throws(
    () => validateProductionEnv({ isProduction: true, jwtSecret: 'too-short' }),
    /FATAL: JWT_SECRET/,
  );
  assert.doesNotThrow(() => validateProductionEnv({
    isProduction: true,
    jwtSecret: 'a-very-strong-cryptographic-secret-key-with-more-than-32-chars',
  }));
});

test('Versioned /api/v1/* endpoints, demo-accounts lockdown, refresh rotation & logout revocation', async () => {
  // Versioned /api/v1/health works identically to /api/health
  const v1Health = await api('/api/v1/health');
  assert.equal(v1Health.status, 200);
  assert.equal(v1Health.data.ok, true);

  // Demo accounts must NOT expose user emails when allowDemoSwitch is false
  const prevDemo = env.allowDemoSwitch;
  try {
    env.allowDemoSwitch = false;
    const lockedDemo = await api('/api/v1/auth/demo-accounts');
    assert.equal(lockedDemo.status, 200);
    assert.equal(lockedDemo.data.allowDemoSwitch, false);
    assert.deepEqual(lockedDemo.data.accounts, []);
  } finally {
    env.allowDemoSwitch = prevDemo;
  }

  // Login returns both access token and refreshToken
  const login = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  assert.equal(login.status, 200);
  assert.ok(login.data.token);
  assert.ok(login.data.refreshToken);

  // Refresh rotates the refresh token and revokes the previous one
  const refreshed = await api('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken: login.data.refreshToken },
  });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.data.token);
  assert.ok(refreshed.data.refreshToken);
  assert.notEqual(refreshed.data.refreshToken, login.data.refreshToken);

  // Reusing the rotated refresh token fails with 401
  const reusedRefresh = await api('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken: login.data.refreshToken },
  });
  assert.equal(reusedRefresh.status, 401);

  // Logout immediately revokes the active access token
  const logout = await api('/api/v1/auth/logout', {
    method: 'POST',
    token: refreshed.data.token,
    body: { refreshToken: refreshed.data.refreshToken },
  });
  assert.equal(logout.status, 200);

  const afterLogout = await api('/api/v1/auth/me', {
    token: refreshed.data.token,
  });
  assert.equal(afterLogout.status, 401);
});

test('WebSockets enforce authentication, support one-time tickets, and scope events by role/org', async () => {
  // 1. Unauthenticated connection must be rejected with close code 4401
  const closeCode = await new Promise(resolve => {
    const anonWs = new WebSocket(wsUrl);
    anonWs.on('close', code => resolve(code));
  });
  assert.equal(closeCode, 4401);

  // 2. Authenticate via single-use WS ticket (no long-lived JWT in URL)
  const paxLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  const ticketRes = await api('/api/v1/auth/ws-ticket', {
    method: 'POST',
    token: paxLogin.data.token,
  });
  assert.equal(ticketRes.status, 200);
  assert.ok(ticketRes.data.ticket);

  const paxEvents = [];
  const paxWs = new WebSocket(`${wsUrl}?ticket=${encodeURIComponent(ticketRes.data.ticket)}`);
  await new Promise((resolve, reject) => {
    paxWs.on('open', resolve);
    paxWs.on('error', reject);
  });
  paxWs.on('message', raw => paxEvents.push(JSON.parse(raw.toString())));

  // Reusing the same one-time ticket must fail with 4401
  const replayCode = await new Promise(resolve => {
    const replayWs = new WebSocket(`${wsUrl}?ticket=${encodeURIComponent(ticketRes.data.ticket)}`);
    replayWs.on('close', code => resolve(code));
  });
  assert.equal(replayCode, 4401);

  // 3. Room scoping: passenger must NOT receive another passenger's private booking event
  broadcastEvent('booking.updated', {
    booking: {
      id: 'BK-OTHER',
      organizationId: 'ORG-001',
      passengerUserId: 'USR-OTHER-PAX',
    },
  });
  // Passenger SHOULD receive their own booking event
  broadcastEvent('booking.updated', {
    booking: {
      id: 'BK-MINE',
      organizationId: 'ORG-001',
      passengerUserId: paxLogin.data.user.id,
    },
  });

  await new Promise(resolve => setTimeout(resolve, 60));
  const bookingIds = paxEvents
    .filter(e => e.event === 'booking.updated')
    .map(e => e.payload?.booking?.id);
  assert.ok(bookingIds.includes('BK-MINE'));
  assert.ok(!bookingIds.includes('BK-OTHER'));

  paxWs.close();
});

test('Webhook replay protection, append-only audit log guard, and Redis GEO proximity index', async () => {
  // 1. Stale PayMongo timestamp is rejected (replay attack protection)
  const prevSecret = env.paymongoWebhookSecret;
  try {
    env.paymongoWebhookSecret = 'whsec_replay_test_secret_1234567890';
    const staleTs = Math.floor(Date.now() / 1000) - 3600; // 1 hour old
    const rawBody = JSON.stringify({ paymentId: 'PAY-01', eventId: 'evt_stale' });
    const sig = crypto.createHmac('sha256', env.paymongoWebhookSecret).update(`${staleTs}.${rawBody}`).digest('hex');

    const res = await fetch(`${baseUrl}/api/v1/payments/webhooks/gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${staleTs},li=${sig}`,
      },
      body: rawBody,
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.match(body.error, /replay window/i);
  } finally {
    env.paymongoWebhookSecret = prevSecret;
  }

  // 2. Append-only audit logs cannot be cleared when allowAuditLogClear is false (production)
  const adminLogin = await api('/api/auth/demo-switch', {
    method: 'POST',
    body: { role: 'cooperative_admin' },
  });
  const prevClear = env.allowAuditLogClear;
  try {
    env.allowAuditLogClear = false;
    const clearRes = await api('/api/v1/admin/audit-logs', {
      method: 'DELETE',
      token: adminLogin.data.token,
    });
    assert.equal(clearRes.status, 403);
    assert.match(clearRes.data.error, /append-only/i);
  } finally {
    env.allowAuditLogClear = prevClear;
  }

  // 3. GEO index returns nearest EVs sorted by distance
  await geoUpdateVehicle('ORG-001', 'EV-NEAR', 7.9064, 125.0942, { battery: 82 });
  await geoUpdateVehicle('ORG-001', 'EV-FAR', 8.1575, 125.1277, { battery: 90 });
  const nearby = await geoSearchNearbyVehicles('ORG-001', 7.9065, 125.0943, 5);
  assert.equal(nearby.length, 1);
  assert.equal(nearby[0].vehicleId, 'EV-NEAR');
});

test('Cooperative Admin can create custom roles, grant/revoke permissions, and is blocked from modifying Super Admin', async () => {
  const caLogin = await api('/api/auth/demo-switch', {
    method: 'POST',
    body: { role: 'cooperative_admin' },
  });
  assert.equal(caLogin.status, 200);
  const caToken = caLogin.data.token;

  // Create custom role (trying to sneak in super_admin-only permission -> server strips it)
  const created = await api('/api/v1/admin/roles', {
    method: 'POST',
    token: caToken,
    body: {
      label: 'Assistant Cashier',
      code: 'AC',
      platform: 'Web',
      permissions: ['payments.read.own', 'remittances.read.own', 'organizations.manage.all'],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.role.key, 'assistant_cashier');
  assert.ok(created.data.role.permissions.includes('payments.read.own'));
  assert.ok(!created.data.role.permissions.includes('organizations.manage.all'));

  // Grant an extra permission to the custom role
  const patched = await api('/api/v1/admin/roles/assistant_cashier/permissions', {
    method: 'PATCH',
    token: caToken,
    body: { permissions: ['payments.read.own', 'remittances.read.own', 'reports.export.own'] },
  });
  assert.equal(patched.status, 200);
  assert.ok(patched.data.permissions.includes('reports.export.own'));

  // Cooperative Admin is blocked from modifying Super Admin permissions
  const blockedSa = await api('/api/v1/admin/roles/super_admin/permissions', {
    method: 'PATCH',
    token: caToken,
    body: { permissions: ['payments.reconcile.own'] },
  });
  assert.equal(blockedSa.status, 403);

  // Clean up custom role
  const deleted = await api('/api/v1/admin/roles/assistant_cashier', {
    method: 'DELETE',
    token: caToken,
  });
  assert.equal(deleted.status, 200);
});
