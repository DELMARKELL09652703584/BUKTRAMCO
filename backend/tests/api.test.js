import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { initWebSocketHub } from '../src/services/wsHub.js';
import { resetLocalDemoState } from '../src/services/store.js';

let server;
let baseUrl;
let wsUrl;

test.before(async () => {
  await resetLocalDemoState();
  const app = createApp();
  server = http.createServer(app);
  initWebSocketHub(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
  wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await resetLocalDemoState();
});

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Passenger driver selection, scheduling, pending-to-confirmed accept, overlap block, decline, and unified 9-status workflow', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);

  const paxAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  assert.equal(paxAuth.status, 200);
  const paxToken = paxAuth.data.token;

  // RBAC check
  const forbiddenAssign = await api('/api/bookings/BK-2043/assign', {
    method: 'POST',
    token: paxToken,
    body: { unitId: 'EV-01' },
  });
  assert.equal(forbiddenAssign.status, 403);

  // Eligible drivers query
  const eligible = await api('/api/bookings/eligible-drivers?pickup=Valencia+City+Plaza&dropoff=Malaybalay+Public+Market', {
    token: paxToken,
  });
  assert.equal(eligible.status, 200);
  assert.ok(eligible.data.drivers.some(d => d.id === 'DRV-01' && d.eligible));

  // 1. Passenger creates scheduled booking choosing DRV-01 -> MUST start as 'pending' (NOT confirmed yet!)
  const futureSchedule = new Date(Date.now() + 3 * 3600 * 1000).toISOString();
  const scheduledReq = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Malaybalay Public Market',
      payment: 'QR Ph',
      selectedDriverId: 'DRV-01',
      scheduledAt: futureSchedule,
    },
  });
  assert.equal(scheduledReq.status, 201);
  const schedBookingId = scheduledReq.data.booking.id;
  assert.equal(scheduledReq.data.booking.status, 'pending');
  assert.equal(scheduledReq.data.booking.driverResponse, 'pending');
  assert.equal(scheduledReq.data.booking.selectedDriverId, 'DRV-01');

  // 2. Driver DRV-01 accepts -> reserves schedule slot and confirms booking
  const drvAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { driverId: 'DRV-01' } });
  const drvToken = drvAuth.data.token;

  const accepted = await api(`/api/bookings/${schedBookingId}/accept`, {
    method: 'POST',
    token: drvToken,
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.data.booking.status, 'confirmed');
  assert.equal(accepted.data.booking.driverResponse, 'accepted');
  assert.equal(accepted.data.schedule.scheduleStatus, 'reserved');

  // 3. Overlapping schedule check: trying to select DRV-01 at same scheduled time must be blocked (409)
  const overlapAttempt = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Aglayan',
      payment: 'Cash',
      selectedDriverId: 'DRV-01',
      scheduledAt: futureSchedule,
    },
  });
  assert.equal(overlapAttempt.status, 409);

  // 4. Unified trip lifecycle: confirmed -> driver-en-route -> arrived -> in-progress -> completed
  assert.equal((await api(`/api/bookings/${schedBookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'driver-en-route' } })).data.booking.status, 'driver-en-route');
  assert.equal((await api(`/api/bookings/${schedBookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'arrived' } })).data.booking.status, 'arrived');
  assert.equal((await api(`/api/bookings/${schedBookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'in-progress' } })).data.booking.status, 'in-progress');

  // QR Ph without merchant verification fails
  const unverifiedQr = await api(`/api/bookings/${schedBookingId}/stage`, {
    method: 'POST',
    token: drvToken,
    body: { stage: 'completed', meterFare: 180, paymentMethod: 'QR Ph', driverReceiptVerified: false },
  });
  assert.equal(unverifiedQr.status, 400);

  const completed = await api(`/api/bookings/${schedBookingId}/stage`, {
    method: 'POST',
    token: drvToken,
    body: {
      stage: 'completed',
      meterFare: 200,
      authorizedDiscount: 40,
      discountReason: 'Senior Citizen (20%)',
      paymentMethod: 'QR Ph',
      qrReceiptRef: 'QRPH-TEST-001',
      driverReceiptVerified: true,
    },
  });
  assert.equal(completed.status, 200);
  assert.equal(completed.data.booking.status, 'completed');
  assert.equal(completed.data.booking.fare, 160);

  // 5. Decline workflow -> Passenger chooses DRV-02 -> DRV-02 declines -> status is 'declined' -> Passenger picks DRV-01
  const bDecline = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: { pickup: 'Malaybalay Terminal', dropoff: 'Aglayan', payment: 'Cash', selectedDriverId: 'DRV-02' },
  });
  assert.equal(bDecline.status, 201);
  const drv2Auth = await api('/api/auth/demo-switch', { method: 'POST', body: { driverId: 'DRV-02' } });
  const declinedRes = await api(`/api/bookings/${bDecline.data.booking.id}/decline`, {
    method: 'POST',
    token: drv2Auth.data.token,
    body: { reason: 'Heading to charging hub' },
  });
  assert.equal(declinedRes.status, 200);
  assert.equal(declinedRes.data.booking.status, 'declined');
  assert.equal(declinedRes.data.booking.driverResponse, 'declined');

  const reselected = await api(`/api/bookings/${bDecline.data.booking.id}/select-driver`, {
    method: 'POST',
    token: paxToken,
    body: { driverId: 'DRV-01' },
  });
  assert.equal(reselected.status, 200);
  assert.equal(reselected.data.booking.status, 'pending');
  assert.equal(reselected.data.booking.driverId, 'DRV-01');

  // 6. Finance reconciles QR Ph & Admin sees booking status history
  const finAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'finance' } });
  const txId = completed.data.payment.id;
  const reconciled = await api(`/api/payments/${txId}/reconcile`, {
    method: 'POST',
    token: finAuth.data.token,
    body: { receiptRef: 'QRPH-TEST-001-VERIFIED' },
  });
  assert.equal(reconciled.status, 200);
  assert.equal(reconciled.data.payment.status, 'reconciled');

  const mgtAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'management' } });
  const mgtBoot = await api('/api/bootstrap', { token: mgtAuth.data.token });
  assert.ok(mgtBoot.data.bookingStatusHistory.some(h => h.bookingId === schedBookingId && h.toStatus === 'confirmed'));
  assert.ok(mgtBoot.data.bookingResponses.some(r => r.bookingId === bDecline.data.booking.id && r.response === 'declined'));
});

test('Dispatch EV Range Guard, Automatic Matching, Cancel, WebSockets, Charging & Backup/Restore', async t => {
  const saAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'super_admin' } });
  const saToken = saAuth.data.token;
  const fmAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'fleet_officer' } });
  const fmToken = fmAuth.data.token;

  const receivedEvents = [];
  const ws = new WebSocket(wsUrl, ['buktramco', saToken]);
  t.after(() => ws.terminate());
  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });
  ws.on('message', raw => receivedEvents.push(JSON.parse(raw.toString())));

  const paxAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'passenger' } });
  const paxToken = paxAuth.data.token;

  // Dispatch queue booking without preselected driver -> low battery on EV-02 -> EV Range Guard blocks EV-02 -> Auto-match picks EV-01
  const lowBatteryRes = await api('/api/fleet/EV-02/telemetry', {
    method: 'PATCH',
    token: fmToken,
    body: { battery: 15 },
  });
  assert.equal(lowBatteryRes.status, 200);

  const b1 = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: { pickup: 'Valencia City Plaza', dropoff: 'Malaybalay Public Market', payment: 'Cash' },
  });
  assert.equal(b1.status, 201);

  const dspAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'dispatch' } });
  const blocked = await api(`/api/bookings/${b1.data.booking.id}/assign`, {
    method: 'POST',
    token: dspAuth.data.token,
    body: { unitId: 'EV-02' },
  });
  assert.equal(blocked.status, 422);

  const autoMatched = await api(`/api/bookings/${b1.data.booking.id}/auto-match`, {
    method: 'POST',
    token: dspAuth.data.token,
  });
  assert.equal(autoMatched.status, 200);
  assert.equal(autoMatched.data.booking.status, 'pending');

  const cancelled = await api(`/api/bookings/${b1.data.booking.id}/cancel`, {
    method: 'POST',
    token: paxToken,
    body: { reason: 'Testing cancellation' },
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.booking.status, 'cancelled');

  // Charging (Fleet Officer) + Backup/Restore (Super Admin)
  const chargeStart = await api('/api/charging/sessions', {
    method: 'POST',
    token: fmToken,
    body: { vehicleId: 'EV-02', stationId: 'CHG-01', notes: 'Top-up' },
  });
  assert.equal(chargeStart.status, 201);

  const chargeDone = await api(`/api/charging/sessions/${chargeStart.data.session.id}/complete`, {
    method: 'POST',
    token: fmToken,
    body: { endBatteryPct: 92, energyKwh: 32 },
  });
  assert.equal(chargeDone.status, 200);

  const backup = await api('/api/admin/backup', { token: saToken });
  assert.equal(backup.status, 200);
  const restore = await api('/api/admin/restore', { method: 'POST', token: saToken, body: backup.data });
  assert.equal(restore.status, 200);

  await new Promise(r => setTimeout(r, 80));
  ws.close();
  assert.ok(receivedEvents.some(e => e.event === 'booking.created'));
  assert.ok(receivedEvents.some(e => e.event === 'booking.cancelled'));
});

test('Admin provisions Driver profile + login credentials and newly created Driver signs in via /api/auth/login', async () => {
  const adminAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'management@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(adminAuth.status, 200);
  const adminToken = adminAuth.data.token;

  const created = await api('/api/drivers', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Carlo Mendoza',
      licenseNo: 'K02-26-881234',
      phone: '09175559988',
      email: 'carlo.mendoza@buktramco.ph',
      password: 'driverPass2026',
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.driver.name, 'Carlo Mendoza');
  assert.equal(created.data.account.email, 'carlo.mendoza@buktramco.ph');
  assert.equal(created.data.account.role, 'driver');
  assert.equal(created.data.account.driverId, created.data.driver.id);

  // Driver signs into Driver Mobile App with Admin-issued credentials
  const driverLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'carlo.mendoza@buktramco.ph', password: 'driverPass2026' },
  });
  assert.equal(driverLogin.status, 200);
  assert.equal(driverLogin.data.user.role, 'driver');
  assert.equal(driverLogin.data.user.driverId, created.data.driver.id);

  // Admin updates driver shift schedule window
  const shiftRes = await api(`/api/drivers/${created.data.driver.id}`, {
    method: 'PATCH',
    token: adminToken,
    body: { availableFrom: '06:30', availableUntil: '20:00' },
  });
  assert.equal(shiftRes.status, 200);
  assert.equal(shiftRes.data.driver.availableFrom, '06:30');
  assert.equal(shiftRes.data.driver.availableUntil, '20:00');

  // Admin resets credentials cleanly
  const resetRes = await api(`/api/drivers/${created.data.driver.id}/account`, {
    method: 'POST',
    token: adminToken,
    body: { email: 'carlo.new@buktramco.ph', password: 'newPass2026' },
  });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.data.account.email, 'carlo.new@buktramco.ph');

  const updatedLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'carlo.new@buktramco.ph', password: 'newPass2026' },
  });
  assert.equal(updatedLogin.status, 200);
  assert.equal(updatedLogin.data.user.driverId, created.data.driver.id);

  // Driver changes own password via authenticated endpoint
  const changeRes = await api('/api/auth/change-password', {
    method: 'POST',
    token: updatedLogin.data.token,
    body: { currentPassword: 'newPass2026', newPassword: 'selfChanged2026' },
  });
  assert.equal(changeRes.status, 200);

  const wrongOld = await api('/api/auth/change-password', {
    method: 'POST',
    token: updatedLogin.data.token,
    body: { currentPassword: 'wrongPassword', newPassword: 'anotherPass2026' },
  });
  assert.equal(wrongOld.status, 401);

  // Forgot password flow via 6-digit verification code
  const reqReset = await api('/api/auth/forgot-password/request', {
    method: 'POST',
    body: { email: 'carlo.new@buktramco.ph' },
  });
  assert.equal(reqReset.status, 200);
  assert.ok(reqReset.data.resetCode);

  const badCode = await api('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: { email: 'carlo.new@buktramco.ph', code: '000000', newPassword: 'recoveredPass2026' },
  });
  assert.equal(badCode.status, 400);

  const completeReset = await api('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      email: 'carlo.new@buktramco.ph',
      code: reqReset.data.resetCode,
      newPassword: 'recoveredPass2026',
    },
  });
  assert.equal(completeReset.status, 200);

  const recoveredLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'carlo.new@buktramco.ph', password: 'recoveredPass2026' },
  });
  assert.equal(recoveredLogin.status, 200);
  assert.equal(recoveredLogin.data.user.driverId, created.data.driver.id);

  // Super Admin resets any user password directly via /api/admin/users/:id
  const saAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'techadmin@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(saAuth.status, 200);
  const adminResetRes = await api(`/api/admin/users/${created.data.account.id}`, {
    method: 'PATCH',
    token: saAuth.data.token,
    body: { password: 'adminSetPass2026' },
  });
  assert.equal(adminResetRes.status, 200);

  const loginAfterAdminReset = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'carlo.new@buktramco.ph', password: 'adminSetPass2026' },
  });
  assert.equal(loginAfterAdminReset.status, 200);
});

test('10-Role RBAC Matrix, Account Creation Hierarchy, Super Admin Financial Lock, EX Read-Only & Support Tickets', async () => {
  const saAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'techadmin@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(saAuth.status, 200);
  const saToken = saAuth.data.token;

  // 1. Strict Page 2 & 5 Restriction: Super Admin CANNOT read/modify finances, dispatch, bookings, or support
  assert.equal((await api('/api/payments', { token: saToken })).status, 403);
  assert.equal((await api('/api/remittances', { token: saToken })).status, 403);
  assert.equal((await api('/api/bookings', { token: saToken })).status, 403);
  assert.equal((await api('/api/drivers', { token: saToken })).status, 403);
  assert.equal((await api('/api/support', { token: saToken })).status, 403);

  // 2. Page 4 Account Creation Hierarchy:
  // Super Admin cannot directly create finance officer -> 403; Super Admin CAN create cooperative_admin -> 201
  const saBlockedFin = await api('/api/admin/users', {
    method: 'POST',
    token: saToken,
    body: { fullName: 'Blocked Cashier', email: 'blocked.fo@buktramco.ph', role: 'finance' },
  });
  assert.equal(saBlockedFin.status, 403);

  const caCreated = await api('/api/admin/users', {
    method: 'POST',
    token: saToken,
    body: { fullName: 'Cooperative Head', email: 'ca.head@buktramco.ph', role: 'cooperative_admin', password: 'coopPass2026' },
  });
  assert.equal(caCreated.status, 201);

  const caLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'ca.head@buktramco.ph', password: 'coopPass2026' },
  });
  assert.equal(caLogin.status, 200);
  const caToken = caLogin.data.token;

  // Cooperative Admin CAN create Customer Support Officer & Executive Management, CANNOT create Super Admin
  assert.equal((await api('/api/admin/users', {
    method: 'POST',
    token: caToken,
    body: { fullName: 'Support Desk', email: 'cs.new@buktramco.ph', role: 'customer_support' },
  })).status, 201);
  assert.equal((await api('/api/admin/users', {
    method: 'POST',
    token: caToken,
    body: { fullName: 'Rogue SA', email: 'rogue.sa@buktramco.ph', role: 'super_admin' },
  })).status, 403);

  // 3. Executive Management (EX) is strictly read-only
  const exAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'board@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(exAuth.status, 200);
  const exToken = exAuth.data.token;
  assert.equal((await api('/api/payments', { token: exToken })).status, 200);
  assert.equal((await api('/api/fleet', { token: exToken })).status, 200);
  assert.equal((await api('/api/fleet', {
    method: 'POST',
    token: exToken,
    body: { plate: 'BKM 9999', model: 'BYD Dolphin' },
  })).status, 403);

  // 4. Customer Support ticket workflow: Passenger creates -> Customer Support updates & resolves
  const paxAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  const createdTicket = await api('/api/support', {
    method: 'POST',
    token: paxAuth.data.token,
    body: {
      category: 'Fare Dispute',
      priority: 'high',
      bookingId: 'BK-2040',
      subject: 'Verify discount calculation',
      description: 'Need receipt check for morning Valencia trip.',
    },
  });
  assert.equal(createdTicket.status, 201);

  const csAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'support@buktramco.ph', password: 'buktramco2026' },
  });
  const resolvedTicket = await api(`/api/support/${createdTicket.data.ticket.id}`, {
    method: 'PATCH',
    token: csAuth.data.token,
    body: { status: 'resolved', resolutionNote: 'Verified Senior Citizen discount applied correctly.' },
  });
  assert.equal(resolvedTicket.status, 200);
  assert.equal(resolvedTicket.data.ticket.status, 'resolved');

  // 5. SOS Emergency Alert, Cooperative Announcements, Finance Refunds/Expenses, Fleet Expiry, Licensing, Saved Places & OTP
  const sosRes = await api('/api/support/sos', {
    method: 'POST',
    token: paxAuth.data.token,
    body: { bookingId: 'BK-2040', locationLabel: 'Valencia Highway', details: 'Flat tire near hub' },
  });
  assert.equal(sosRes.status, 201);
  assert.equal(sosRes.data.ticket.status, 'escalated');
  assert.equal(sosRes.data.ticket.priority, 'urgent');

  const announceOk = await api('/api/admin/announcements', {
    method: 'POST',
    token: caToken,
    body: { title: 'Storm Advisory', message: 'Drive carefully along Aglayan.', targetRole: 'driver', type: 'alert' },
  });
  assert.equal(announceOk.status, 201);
  assert.equal((await api('/api/admin/announcements', {
    method: 'POST',
    token: saToken,
    body: { title: 'Blocked', message: 'SA cannot broadcast coop announcements' },
  })).status, 403);

  const finAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'finance@buktramco.ph', password: 'buktramco2026' },
  });
  const finToken = finAuth.data.token;
  const refundOk = await api('/api/payments/TX-901/refund', {
    method: 'POST',
    token: finToken,
    body: { amountPhp: 20, reason: 'Overcharge correction' },
  });
  assert.equal(refundOk.status, 201);
  assert.equal((await api('/api/payments/TX-901/refund', {
    method: 'POST',
    token: saToken,
    body: { amountPhp: 10, reason: 'Unauthorized SA refund' },
  })).status, 403);

  const expOk = await api('/api/payments/charging-expenses', {
    method: 'POST',
    token: finToken,
    body: { vehicleId: 'EV-01', stationName: 'Valencia Hub', energyKwh: 35, amountPhp: 620, referenceNo: 'INV-88' },
  });
  assert.equal(expOk.status, 201);

  const fmAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'fleet@buktramco.ph', password: 'buktramco2026' },
  });
  const compOk = await api('/api/fleet/EV-01', {
    method: 'PATCH',
    token: fmAuth.data.token,
    body: {
      odometerKm: 19200,
      insuranceExpiry: '2027-06-30',
      registrationExpiry: '2027-05-15',
      repairEntry: { notes: 'Brake fluid flush', costPhp: 1200, serviceProvider: 'Bukidnon EV Service' },
    },
  });
  assert.equal(compOk.status, 200);
  assert.equal(compOk.data.vehicle.odometerKm, 19200);

  const licOk = await api('/api/admin/licensing', {
    method: 'PATCH',
    token: saToken,
    body: { licensedUnits: 15, status: 'Active' },
  });
  assert.equal(licOk.status, 200);
  assert.equal(licOk.data.licensing.licensedUnits, 15);
  assert.equal((await api('/api/admin/licensing', {
    method: 'PATCH',
    token: caToken,
    body: { licensedUnits: 99 },
  })).status, 403);

  const placeRes = await api('/api/auth/saved-places', {
    method: 'POST',
    token: paxAuth.data.token,
    body: { label: 'Campus', address: 'Malaybalay Terminal' },
  });
  assert.equal(placeRes.status, 201);

  const otpReq = await api('/api/auth/register/request-otp', {
    method: 'POST',
    body: { email: 'otp.rider@example.ph', phone: '09171234567' },
  });
  assert.equal(otpReq.status, 200);
  assert.ok(otpReq.data.testOtpCode);
  const otpReg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'OTP Verified Rider',
      email: 'otp.rider@example.ph',
      password: 'riderPass2026',
      phone: '09171234567',
      ra10173Consent: true,
      otpCode: otpReq.data.testOtpCode,
    },
  });
  assert.equal(otpReg.status, 201);
});

test('Phase II readiness: health integrations, password reset flow, and rejection of legacy webhook signatures', async () => {
  const headRes = await fetch(`${baseUrl}/api/health`, { method: 'HEAD' });
  assert.equal(headRes.status, 200);

  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(typeof health.data.integrations?.keepAlivePath, 'string');
  assert.equal(typeof health.data.integrations?.emailOtpConfigured, 'boolean');

  // Forgot-password request + invalid code check + complete reset + login
  const resetReq = await api('/api/auth/forgot-password/request', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph' },
  });
  assert.equal(resetReq.status, 200);
  assert.ok(resetReq.data.resetCode);

  const badReset = await api('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', code: '000000', newPassword: 'updatedPass2026' },
  });
  assert.equal(badReset.status, 400);

  const okReset = await api('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', code: resetReq.data.resetCode, newPassword: 'updatedPass2026' },
  });
  assert.equal(okReset.status, 200);

  const relogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'updatedPass2026' },
  });
  assert.equal(relogin.status, 200);

  // Legacy unsigned/unbound payment IDs must never authorize a settlement.
  const caAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'coopadmin@buktramco.ph', password: 'buktramco2026' },
  });
  const caToken = caAuth.data.token;
  const origSecret = env.paymongoWebhookSecret;
  env.paymongoWebhookSecret = 'test_paymongo_secret_123';
  try {
    const payload = { provider: 'paymongo', paymentId: 'TX-901', eventId: 'EVT-TEST-01' };

    const badSigRes = await fetch(`${baseUrl}/api/payments/webhooks/gateway`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-signature': 'deadbeef' },
      body: JSON.stringify(payload),
    });
    assert.equal(badSigRes.status, 401);

  } finally {
    env.paymongoWebhookSecret = origSecret;
  }

  // User deletion safeguard & admin removal check
  const selfDeleteRes = await api(`/api/admin/users/${caAuth.data.user.id}`, {
    method: 'DELETE',
    token: caToken,
  });
  assert.equal(selfDeleteRes.status, 400);

  const tempStaffRes = await api('/api/admin/users', {
    method: 'POST',
    token: caToken,
    body: { fullName: 'Temp Staff', email: 'temp.staff@buktramco.ph', role: 'dispatch' },
  });
  assert.equal(tempStaffRes.status, 201);
  const delStaffRes = await api(`/api/admin/users/${tempStaffRes.data.user.id}`, {
    method: 'DELETE',
    token: caToken,
  });
  assert.equal(delStaffRes.status, 200);
  assert.equal(delStaffRes.data.deletedUserId, tempStaffRes.data.user.id);

  // Audit logs clear endpoint check
  const clearAuditRes = await api('/api/admin/audit-logs', {
    method: 'DELETE',
    token: caToken,
  });
  assert.equal(clearAuditRes.status, 200);
  assert.equal(clearAuditRes.data.cleared, true);
});

test('Passenger Cash & Major Card Payments (Debit Card & Credit Card) Booking, Saved Cards & Settlement', async () => {
  const paxAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'passenger' } });
  const paxToken = paxAuth.data.token;
  const drvAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { driverId: 'DRV-02' } });
  const drvToken = drvAuth.data.token;
  const finAuth = await api('/api/auth/demo-switch', { method: 'POST', body: { role: 'finance' } });
  const finToken = finAuth.data.token;

  // Save masked debit & credit cards + GCash wallet
  const savedCardRes = await api('/api/auth/saved-cards', {
    method: 'POST',
    token: paxToken,
    body: { cardType: 'Credit Card', cardBrand: 'Mastercard', cardLast4: '5500', cardholderName: 'Alex Santos', cardExpiry: '12/28', label: 'My Mastercard', isDefault: true },
  });
  assert.equal(savedCardRes.status, 201);
  assert.equal(savedCardRes.data.savedCard.cardBrand, 'Mastercard');
  assert.equal(savedCardRes.data.savedCard.cardLast4, '5500');

  const savedGcashRes = await api('/api/auth/saved-cards', {
    method: 'POST',
    token: paxToken,
    body: { cardType: 'GCash', gcashNumber: '09171234567', accountName: 'Alex Santos' },
  });
  assert.equal(savedGcashRes.status, 201);
  assert.equal(savedGcashRes.data.savedCard.cardType, 'GCash');
  assert.equal(savedGcashRes.data.savedCard.cardLast4, '4567');

  const invalidMethodRes = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: { pickup: 'Valencia City Plaza', dropoff: 'Aglayan', payment: 'CryptoCoin' },
  });
  assert.equal(invalidMethodRes.status, 400);

  // Create Debit Card booking (Visa)
  const debitBooking = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Malaybalay Terminal',
      payment: 'Debit Card',
      cardBrand: 'Visa',
      cardLast4: '4242',
      selectedDriverId: 'DRV-02',
    },
  });
  assert.equal(debitBooking.status, 201);
  assert.equal(debitBooking.data.booking.payment, 'Debit Card');
  assert.equal(debitBooking.data.booking.cardBrand, 'Visa');
  assert.equal(debitBooking.data.booking.cardLast4, '4242');

  const bookingId = debitBooking.data.booking.id;
  assert.equal((await api(`/api/bookings/${bookingId}/accept`, { method: 'POST', token: drvToken })).status, 200);
  assert.equal((await api(`/api/bookings/${bookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'driver-en-route' } })).status, 200);
  assert.equal((await api(`/api/bookings/${bookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'arrived' } })).status, 200);
  assert.equal((await api(`/api/bookings/${bookingId}/stage`, { method: 'POST', token: drvToken, body: { stage: 'in-progress' } })).status, 200);

  // Driver completes settlement with Credit Card (JCB)
  const completedCard = await api(`/api/bookings/${bookingId}/stage`, {
    method: 'POST',
    token: drvToken,
    body: {
      stage: 'completed',
      meterFare: 175,
      paymentMethod: 'Credit Card',
      cardBrand: 'JCB',
      cardLast4: '8899',
      qrReceiptRef: 'POS-JCB-8899',
      driverReceiptVerified: true,
    },
  });
  assert.equal(completedCard.status, 200);
  assert.equal(completedCard.data.booking.payment, 'Credit Card');
  assert.equal(completedCard.data.booking.cardBrand, 'JCB');
  assert.equal(completedCard.data.payment.status, 'pending-verify');
  assert.ok(completedCard.data.payment.method.includes('Credit Card · JCB •••• 8899'));

  // Finance verifies card slip
  const reconcileCard = await api(`/api/payments/${completedCard.data.payment.id}/reconcile`, {
    method: 'POST',
    token: finToken,
    body: { receiptRef: 'POS-JCB-8899-OK' },
  });
  assert.equal(reconcileCard.status, 200);
  assert.equal(reconcileCard.data.payment.status, 'reconciled');

  // Cleanup saved card & GCash wallet
  const delCard = await api(`/api/auth/saved-cards/${savedCardRes.data.savedCard.id}`, {
    method: 'DELETE',
    token: paxToken,
  });
  assert.equal(delCard.status, 200);
  assert.equal((await api(`/api/auth/saved-cards/${savedGcashRes.data.savedCard.id}`, { method: 'DELETE', token: paxToken })).status, 200);

  // Create GCash booking and complete settlement
  const gcashBooking = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Malaybalay Public Market',
      payment: 'GCash',
      gcashNumber: '09171234567',
      gcashAccountName: 'Alex Santos',
      selectedDriverId: 'DRV-02',
    },
  });
  assert.equal(gcashBooking.status, 201);
  assert.equal(gcashBooking.data.booking.payment, 'GCash');
  assert.equal(gcashBooking.data.booking.gcashPhoneMasked, '0917 ••• 4567');

  // Security checks: reject raw PAN/CVV/MPIN, reject expired card, prevent double-reconcile & cumulative over-refund
  const rawPanRes = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: {
      pickup: 'Valencia City Plaza',
      dropoff: 'Aglayan',
      payment: 'Credit Card',
      cardNumber: '4242424242424242',
      cvv: '123',
    },
  });
  assert.equal(rawPanRes.status, 400);

  const expiredCardRes = await api('/api/auth/saved-cards', {
    method: 'POST',
    token: paxToken,
    body: { cardType: 'Debit Card', cardBrand: 'Visa', cardLast4: '4242', cardholderName: 'Alex Santos', cardExpiry: '01/20' },
  });
  assert.equal(expiredCardRes.status, 400);

  const badGcashRes = await api('/api/auth/saved-cards', {
    method: 'POST',
    token: paxToken,
    body: { cardType: 'GCash', gcashNumber: '08123', accountName: 'Alex' },
  });
  assert.equal(badGcashRes.status, 400);

  // Double reconcile conflict check + cumulative refund guard on the completed card tx
  const txId = completedCard.data.payment.id;
  assert.equal(typeof completedCard.data.payment.integritySig, 'string');
  const dupReconcile = await api(`/api/payments/${txId}/reconcile`, {
    method: 'POST',
    token: finToken,
    body: { receiptRef: 'DUP-CHECK' },
  });
  assert.equal(dupReconcile.status, 409);

  assert.equal((await api(`/api/payments/${txId}/refund`, { method: 'POST', token: finToken, body: { amountPhp: 100, reason: 'Partial fare adjustment' } })).status, 201);
  const overRefund = await api(`/api/payments/${txId}/refund`, { method: 'POST', token: finToken, body: { amountPhp: 100, reason: 'Exceeds remaining 75' } });
  assert.equal(overRefund.status, 422);
});

test('Master Proposal compliance: offer timeout/reassignment, driver accreditation & suspension session revocation, and strict RBAC guards', async () => {
  await resetLocalDemoState();
  const paxAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'alex.santos@passenger.ph', password: 'buktramco2026' },
  });
  const paxToken = paxAuth.data.token;
  const dspAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'dispatch@buktramco.ph', password: 'buktramco2026' },
  });
  const dspToken = dspAuth.data.token;
  const omAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'management@buktramco.ph', password: 'buktramco2026' },
  });
  const omToken = omAuth.data.token;
  const fmAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'fleet@buktramco.ph', password: 'buktramco2026' },
  });
  const fmToken = fmAuth.data.token;

  // 1. Strict RBAC: Fleet Officer cannot cancel bookings (View Only on Bookings); Passenger cannot reset demo state
  assert.equal((await api('/api/bookings/BK-2043/cancel', {
    method: 'POST',
    token: fmToken,
    body: { reason: 'FM should not cancel bookings' },
  })).status, 403);
  assert.equal((await api('/api/admin/reset-demo', { method: 'POST', token: paxToken })).status, 403);

  // 2. Offer timeout -> releases offer as timed_out -> Dispatch reassigns -> isReassigned: true
  const reqRes = await api('/api/bookings', {
    method: 'POST',
    token: paxToken,
    body: { pickup: 'Valencia City Plaza', dropoff: 'Aglayan', payment: 'Cash', selectedDriverId: 'DRV-02' },
  });
  assert.equal(reqRes.status, 201);
  assert.ok(reqRes.data.booking.offerExpiresAtIso);
  const bookingId = reqRes.data.booking.id;

  const timedOutRes = await api(`/api/bookings/${bookingId}/timeout`, {
    method: 'POST',
    token: dspToken,
  });
  assert.equal(timedOutRes.status, 200);
  assert.equal(timedOutRes.data.booking.status, 'timed_out');
  assert.equal(timedOutRes.data.booking.driverResponse, 'timed_out');

  const reassignedRes = await api(`/api/bookings/${bookingId}/assign`, {
    method: 'POST',
    token: dspToken,
    body: { unitId: 'EV-01' },
  });
  assert.equal(reassignedRes.status, 200);
  assert.equal(reassignedRes.data.booking.status, 'pending');
  assert.equal(reassignedRes.data.booking.isReassigned, true);

  // 3. Driver accreditation update & suspension immediately revokes active JWT session
  const drvAuth = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'jessa.lim@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(drvAuth.status, 200);
  const drvToken = drvAuth.data.token;

  const docRes = await api('/api/drivers/DRV-02', {
    method: 'PATCH',
    token: omToken,
    body: { accreditationNo: 'BKM-ACC-002X', accreditationExpiry: '2028-09-30', licenseExpiry: '2029-01-15' },
  });
  assert.equal(docRes.status, 200);
  assert.equal(docRes.data.driver.accreditationNo, 'BKM-ACC-002X');

  const suspendRes = await api('/api/drivers/DRV-02', {
    method: 'PATCH',
    token: omToken,
    body: { suspended: true, suspensionReason: 'Document verification hold' },
  });
  assert.equal(suspendRes.status, 200);
  assert.equal(suspendRes.data.driver.status, 'suspended');
  assert.equal(suspendRes.data.driver.online, false);

  // Existing JWT must immediately fail with 401
  assert.equal((await api('/api/bootstrap', { token: drvToken })).status, 401);

  // Reactivating restores access cleanly
  const reactivateRes = await api('/api/drivers/DRV-02', {
    method: 'PATCH',
    token: omToken,
    body: { suspended: false },
  });
  assert.equal(reactivateRes.status, 200);
  assert.equal(reactivateRes.data.driver.suspended, false);
  const reLoginDrv = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'jessa.lim@buktramco.ph', password: 'buktramco2026' },
  });
  assert.equal(reLoginDrv.status, 200);
});
