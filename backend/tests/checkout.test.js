import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import http from 'node:http';
import { once } from 'node:events';
import WebSocket from 'ws';
import { initWebSocketHub } from '../src/services/wsHub.js';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { env, originAllowed } from '../src/config/env.js';
import { changedRecords, commitRidePayment, readDriverCompliance, readState, resetLocalDemoState, syncToSupabase, updateState } from '../src/services/store.js';

const localFetch = globalThis.fetch;
let server, origin, passenger, driver;
const path = '/api/bookings/BK-2043';
async function request(endpoint, token, body, headers = {}) {
  const response = await localFetch(origin + endpoint, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text.startsWith('{') ? JSON.parse(text) : text };
}
async function signIn(account) {
  const { data } = await request('/api/auth/demo-switch', '', account);
  assert.ok(data.token);
  return data.token;
}
test.before(async () => {
  assert.equal(env.isTestRun, true);
  assert.equal(env.supabaseUrl, '');
  env.mobileOrigin = 'https://rides.example.test';
  env.paymongoSecretKey = 'sk_test_fixture';
  env.paymongoWebhookSecret = 'server-only-test-fixture';
  server = http.createServer(createApp());
  initWebSocketHub(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise(resolve => server.close(resolve)));
test.beforeEach(async () => {
  await resetLocalDemoState();
  passenger = await signIn({ role: 'passenger' });
  driver = await signIn({ driverId: 'DRV-01' });
});
async function startTrip(method) {
  await updateState(state => {
    Object.assign(state.governance, { phase2Approved: true, phase2Provider: 'paymongo' });
    state.bookings.find(b => b.id === 'BK-2043').payment = method;
  });
  assert.equal((await request(path + '/accept', driver, {})).status, 200);
  for (const stage of ['driver-en-route', 'arrived', 'in-progress']) {
    assert.equal((await request(path + '/stage', driver, { stage })).status, 200);
  }
}
const complete = (fields = {}) => request(path + '/stage', driver, { stage: 'completed', meterFare: 175, ...fields });

test('Cash needs an assigned driver, explicit meter and collection confirmation. Retries create one receipt.', async () => {
  await startTrip('Cash');
  const otherDriver = await signIn({ driverId: 'DRV-02' });
  assert.equal((await request(path + '/stage', otherDriver, { stage: 'completed', meterFare: 100, driverReceiptVerified: true })).status, 403);
  assert.equal((await complete()).status, 400);
  assert.equal((await complete({ driverReceiptVerified: true, meterFare: '' })).status, 400);
  const [one, two] = await Promise.all([complete({ driverReceiptVerified: true }), complete({ driverReceiptVerified: true })]);
  assert.equal(one.status, 200);
  assert.equal(two.data.payment.id, one.data.payment.id);
  assert.equal(one.data.payment.status, 'reconciled');
  assert.equal(one.data.payment.amount, 175);
  assert.equal((await readState()).ledger.filter(t => t.trip === 'BK-2043').length, 1);
  assert.equal((await request('/api/payments/' + one.data.payment.id + '/checkout', passenger, {})).status, 409);
});

for (const method of ['Credit Card', 'Debit Card', 'GCash']) {
  test(method + ' uses one hosted checkout, encrypted redirect and verified, replay-safe settlement', async t => {
    await startTrip(method);
    assert.equal((await complete({ paymentMethod: 'Cash', driverReceiptVerified: true })).status, 409);
    const { data: { payment } } = await complete();
    assert.equal(payment.status, 'pending-verify');
    assert.equal(payment.driverReceiptVerified, false);
    const endpoint = '/api/payments/' + payment.id;
    const checkout = endpoint + '/checkout';
    assert.equal((await request(checkout, driver, {})).status, 403);
    assert.equal((await request(checkout, '', {})).status, 401);
    assert.equal((await request(checkout, passenger, { amount: 1 })).status, 400);
    assert.equal((await request(endpoint + '/reconcile', await signIn({ role: 'finance' }), {})).status, 409);
    const source = method === 'GCash' ? 'gcash' : 'card';
    const hosted = 'https://checkout.paymongo.com/fixture-private';
    let calls = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      calls++;
      assert.equal(url, 'https://api.paymongo.com/v2/checkout_sessions');
      const attrs = JSON.parse(options.body).data.attributes;
      assert.equal(attrs.line_items[0].amount, 17500);
      assert.equal(attrs.reference_number, payment.id);
      assert.deepEqual(attrs.payment_method_types, [source]);
      assert.equal(attrs.success_url, env.mobileOrigin + '/passenger?payment=' + payment.id);
      return Response.json({ data: { id: 'cs_fixture', attributes: { checkout_url: calls === 1 ? 'https://invalid.test' : hosted } } });
    });
    assert.equal((await request(checkout, passenger, {})).status, 502);
    const results = await Promise.all([request(checkout, passenger, {}), request(checkout, passenger, {})]);
    for (const result of results) assert.equal(result.data.checkoutUrl, hosted);
    assert.equal(calls, 2);
    const saved = (await readState()).ledger.find(p => p.id === payment.id);
    assert.ok(saved.checkoutUrlEnc && !saved.checkoutUrlEnc.includes('fixture-private'));
    assert.doesNotMatch(JSON.stringify((await request('/api/bootstrap', passenger)).data), /checkoutUrlEnc|fixture-private|sk_test_fixture/);

    const webhook = (changes = {}, age = 0, signatureKey = env.paymongoWebhookSecret, ref = payment.id) => {
      const attributes = { amount: 17500, currency: 'PHP', source: { type: source }, status: 'paid', ...changes };
      const session = { id: 'cs_fixture', attributes: { reference_number: ref, payments: [{ id: 'pay_demo', attributes }] } };
      const raw = JSON.stringify({ data: { attributes: { type: 'checkout_session.payment.paid', livemode: false, data: session } } }, null, 2);
      const ts = Math.floor(Date.now() / 1000) - age;
      const sig = createHmac('sha256', signatureKey).update(ts + '.' + raw).digest('hex');
      return request('/api/payments/webhooks/gateway', '', raw, { 'Paymongo-Signature': 't=' + ts + ',te=' + sig + ',li=' });
    };
    assert.equal((await webhook({}, 3600)).status, 401);
    assert.equal((await webhook({}, 0, 'incorrect')).status, 401);
    assert.equal((await webhook({}, 0, undefined, 'other')).status, 422);
    for (const fields of [{ amount: 175 }, { currency: 'USD' }, { source: { type: 'other' } }, { livemode: true }, { status: 'failed' }]) {
      assert.equal((await webhook(fields)).status, 422);
    }
    assert.equal((await readState()).ledger.find(p => p.id === payment.id).status, 'pending-verify');
    assert.equal((await webhook()).data.duplicate, false);
    assert.equal((await webhook()).data.duplicate, true);
    assert.equal((await request(checkout, passenger, {})).status, 409);
    const settled = (await readState()).ledger.find(p => p.id === payment.id);
    assert.equal(settled.status, 'reconciled');
    assert.equal(settled.receiptRef, 'pay_demo');
    assert.equal(settled.checkoutUrlEnc, null);
  });
}

test('Account isolation uses IDs, scopes alerts and revokes previous sessions after password changes', async () => {
  const profile = { fullName: 'Alex Santos', email: 'different@example.test', phone: '09170001111', password: 'fixture-password', ra10173Consent: true };
  for (const change of [{ phone: '123' }, { email: 'invalid' }, { password: '123' }, { ra10173Consent: 'no' }]) {
    assert.equal((await request('/api/auth/register', '', { ...profile, ...change })).status, 400);
  }
  const registered = await request('/api/auth/register', '', profile);
  assert.equal(registered.status, 201);
  const other = registered.data.token;
  await updateState(state => {
    state.notifications.unshift({ id: 'shared', organizationId: 'ORG-001', text: 'General announcement', targetRole: 'passenger' });
  });
  assert.equal((await request('/api/notifications/read-all', passenger, {})).status, 200);
  const snapshot = (await request('/api/bootstrap', other)).data;
  assert.equal(snapshot.bookings.length, 0);
  assert.equal(snapshot.ledger.length, 0);
  assert.equal(snapshot.savedCards.length, 0);
  const notice = snapshot.notifications.find(n => n.id === 'shared');
  assert.equal(notice.read, false);
  assert.equal(notice.readBy, undefined);
  assert.equal((await request('/api/bootstrap', passenger)).data.notifications.find(n => n.id === 'shared').read, true);
  assert.equal((await request(path + '/cancel', other, {})).status, 403);
  await startTrip('Credit Card');
  const { data: { payment } } = await complete();
  assert.equal((await request('/api/payments/' + payment.id + '/checkout', other, {})).status, 404);
  assert.equal((await request(path + '/feedback', other, { rating: 5 })).status, 403);
  const changed = await request('/api/auth/change-password', other, { currentPassword: profile.password, newPassword: 'updated-local-password' });
  assert.equal(changed.status, 200);
  assert.equal((await request('/api/bootstrap', other)).status, 401);
  assert.equal((await request('/api/bootstrap', changed.data.token)).status, 200);
  await updateState(state => { state.users.find(u => u.id === registered.data.user.id).isActive = false; });
  assert.equal((await request('/api/bootstrap', changed.data.token)).status, 401);
});

test('Sensitive payment data is rejected and payment reminders only retain the last four digits', async () => {
  const url = '/api/auth/saved-cards';
  const reminder = { cardType: 'GCash', cardLast4: '4321' };
  assert.equal((await request(url, driver, reminder)).status, 403);
  for (const extra of [{ cvv: '123' }, { gcashPin: '1234' }, { cardNumber: 'invalid' }, { label: '4111 1111 1111 1111' }, { nested: { cvc: 123 } }]) {
    assert.equal((await request(url, passenger, { ...reminder, ...extra })).status, 400);
  }
  assert.equal((await request(url, passenger, { ...reminder, cardLast4: '123456' })).status, 400);
  const result = await request(url, passenger, { ...reminder, accountName: 'Wallet Name' });
  assert.ok(result.status === 200 || result.status === 201);
  const cards = (await request(url, passenger)).data.savedCards;
  assert.ok(cards.some(c => c.cardType === 'GCash' && c.cardLast4 === '4321'));
  assert.doesNotMatch(JSON.stringify(cards), /gcashPhoneEnc|cardholderNameEnc|cardExpiryEnc|Wallet Name/);
});

test('Vehicle, offline sync and charging operations respect assignments and active trips', async () => {
  const other = await signIn({ driverId: 'DRV-02' });
  const endpoint = '/api/charging/sessions';
  const charge = { vehicleId: 'EV-01', stationId: (await readState()).chargingStations.find(s => s.availableBays > 0 && s.status !== 'maintenance').id };
  assert.equal((await request(endpoint, other, charge)).status, 403);
  const started = await request(endpoint, driver, charge);
  assert.equal(started.status, 201);
  const stop = endpoint + '/' + started.data.session.id + '/complete';
  assert.equal((await request('/api/charging', passenger)).data.sessions.length, 0);
  assert.equal((await request(endpoint, driver, charge)).status, 409);
  assert.equal((await request(path + '/accept', driver, {})).status, 409);
  assert.equal((await request(stop, other, { endBatteryPct: 99 })).status, 403);
  assert.equal((await request(stop, driver, { endBatteryPct: 150 })).status, 400);
  assert.equal((await request(stop, driver, { endBatteryPct: 99, energyKwh: 8 })).status, 200);
  assert.equal((await request(path + '/accept', driver, {})).status, 200);
  assert.equal((await request(endpoint, driver, charge)).status, 409);
  assert.equal((await request(path + '/stage', driver, { stage: 'driver-en-route' })).status, 200);
  const sync = '/api/dispatch/sync-offline';
  const actions = ['arrived', 'in-progress'].map(stage => ({ syncId: stage, type: 'stage', bookingId: 'BK-2043', stage }));
  assert.equal((await request(sync, other, { actions })).status, 403);
  assert.equal((await request(sync, driver, { actions })).status, 200);
  assert.equal((await request(sync, driver, { actions })).status, 200);
  assert.equal((await request(sync, driver, { actions: [{ ...actions[0], stage: 'completed' }] })).status, 400);
  assert.equal((await readState()).bookings.find(b => b.id === 'BK-2043').status, 'in-progress');
});

test('Supabase mapping writes only changed rows and preserves GCash, checkout and read receipts', async () => {
  const before = await readState();
  const after = structuredClone(before);
  const writes = new Map();
  const db = { from: name => ({ upsert: async rows => {
    writes.set(name, rows);
    return { error: null };
  } }) };
  after.fleet[0].battery = 12;
  await syncToSupabase(changedRecords(before, after), db);
  assert.equal(writes.get('vehicles').length, 1);
  assert.equal(writes.has('payments'), false);
  assert.equal(writes.has('app_users'), false);
  assert.equal(writes.has('bookings'), false);
  writes.clear();
  after.savedCards = [{ id: 'card-fixture', userId: 'user', cardType: 'GCash', cardLast4: '1234' }];
  after.notifications.unshift({ id: 'note-fixture', readBy: ['user'], text: 'Sample' });
  Object.assign(after.ledger[0], { checkoutId: 'cs_123', checkoutUrlEnc: 'encrypted', integritySig: 'signature' });
  await syncToSupabase(changedRecords(before, after), db);
  assert.equal(writes.get('passenger_saved_cards')[0].card_type, 'GCash');
  assert.deepEqual(writes.get('notifications')[0].read_by, ['user']);
  assert.equal(writes.get('payments')[0].checkout_url_enc, 'encrypted');
  assert.equal(writes.get('payments')[0].integrity_sig, 'signature');
});

test('An edited ledger entry cannot start checkout or be verified by finance', async () => {
  await startTrip('GCash');
  const { data: { payment } } = await complete();
  await updateState(state => { state.ledger.find(tx => tx.id === payment.id).integritySig = '0'.repeat(32); });
  const path = '/api/payments/' + payment.id;
  assert.equal((await request(path + '/checkout', passenger, {})).status, 409);
  assert.equal((await request(path + '/reconcile', await signIn({ role: 'finance' }), {})).status, 409);
});

test('Cash settlement maps to a single server RPC and reports stale updates', async () => {
  await startTrip('Cash');
  const before = structuredClone(await readState());
  const { data: { payment } } = await complete({ driverReceiptVerified: true });
  const changes = changedRecords(before, await readState());
  const db = { rpc: async (name, args) => {
    assert.equal(name, 'commit_ride_payment');
    assert.equal(args.ride.id, payment.trip);
    assert.equal(args.vehicle.id, 'EV-01');
    assert.equal(args.fare.amount_php, 175);
    assert.equal(args.fare.integrity_sig, payment.integritySig);
    assert.equal(args.transition.to_status, 'completed');
    assert.equal(args.notice.target_role, 'passenger');
    assert.equal(args.audit_entry.action, 'booking.complete_settle');
    return { error: null };
  } };
  await commitRidePayment(changes, db);
  await assert.rejects(commitRidePayment(changes, { rpc: async () => ({ error: { code: '23505' } }) }), { status: 409 });
});

test('WebSocket sessions close after a password change and require the replacement token', { timeout: 6000 }, async t => {
  function connect(token) {
    const socket = new WebSocket(origin.replace('http:', 'ws:') + '/ws', ['buktramco', token]);
    t.after(() => socket.terminate());
    return socket;
  }
  const active = connect(passenger);
  await once(active, 'message');
  const closed = once(active, 'close');
  const changed = await request('/api/auth/change-password', passenger, {
    currentPassword: 'buktramco2026', newPassword: 'SessionReplacementTest2026!',
  });
  assert.equal(changed.status, 200);
  assert.equal((await closed)[0], 1008);
  assert.equal((await once(connect(passenger), 'close'))[0], 1008);
  const [welcome] = await once(connect(changed.data.token), 'message');
  assert.equal(JSON.parse(welcome.toString()).event, 'ws.connected');
});

test('A scheduled passenger sees pickup estimates and precise GPS only during their own pickup', async () => {
  await updateState(state => {
    const ride = state.bookings.find(item => item.id === 'BK-2043');
    Object.assign(ride, { isScheduled: true, status: 'confirmed', unit: 'EV-01', driverId: 'DRV-01' });
    const car = state.fleet.find(v => v.id === ride.unit);
    Object.assign(car, { tripId: null, currentLat: 7.9, currentLng: 125.1, status: 'available' });
  });
  const before = (await request('/api/bootstrap', passenger)).data;
  assert.equal(before.fleet.find(v => v.id === 'EV-01')?.currentLat, undefined);
  assert.equal(before.bookings.find(b => b.id === 'BK-2043').pickupEtaMin, undefined);
  await updateState(state => {
    state.bookings.find(item => item.id === 'BK-2043').status = 'driver-en-route';
    state.fleet.find(v => v.id === 'EV-01').tripId = 'BK-2043';
  });
  const during = (await request('/api/bootstrap', passenger)).data;
  assert.equal(during.fleet.find(v => v.id === 'EV-01').currentLat, 7.9);
  assert.ok(during.bookings.find(b => b.id === 'BK-2043').pickupEtaMin > 0);
});

test('Render allows only the configured portal origins and rejects insecure requests', () => {
  const prior = { nodeEnv: env.nodeEnv, corsOrigin: env.corsOrigin };
  const host = process.env.RENDER_EXTERNAL_HOSTNAME;
  try {
    Object.assign(env, { nodeEnv: 'production', corsOrigin: '' });
    process.env.RENDER_EXTERNAL_HOSTNAME = 'buktramco-api.onrender.com';
    for (const site of ['admin', 'dispatch', 'user-driver']) {
      assert.ok(originAllowed('https://buktramco-' + site + '.onrender.com'));
    }
    assert.equal(originAllowed('http://buktramco-admin.onrender.com'), false);
    assert.equal(originAllowed('https://buktramco-admin.onrender.com.example.test'), false);
    process.env.RENDER_EXTERNAL_HOSTNAME = 'other.onrender.com';
    assert.equal(originAllowed('https://buktramco-admin.onrender.com'), false);
  } finally {
    Object.assign(env, prior);
    if (host === undefined) delete process.env.RENDER_EXTERNAL_HOSTNAME;
    else process.env.RENDER_EXTERNAL_HOSTNAME = host;
  }
});

test('A pending compliance migration permits sign-in and unrelated writes without losing compliance edits', async () => {
  const db = code => ({ from: () => ({ select: async () => ({ error: { code } }) }) });
  assert.equal((await readDriverCompliance(db('PGRST205'))).unavailable, true);
  await assert.rejects(readDriverCompliance(db('42501')));
  const before = { ...await readState(), driverComplianceAvailable: false };
  const after = structuredClone(before);
  after.notifications.unshift({ id: 'new-notice', type: 'info', text: 'Trip update' });
  const writes = new Map();
  await syncToSupabase(changedRecords(before, after), { from: table => ({ upsert: rows => {
    writes.set(table, rows);
    return { error: null };
  } }) });
  assert.ok(!('read_by' in writes.get('notifications')[0]));
  assert.equal(writes.has('driver_compliance'), false);
  // Creating a new driver without custom compliance fields succeeds pre-009
  const withNewDriver = structuredClone(before);
  withNewDriver.drivers.push({ id: 'DRV-03', name: 'New Driver', licenseNo: 'K02-24-33', unit: 'EV-01', licenseExpiry: '', accreditationExpiry: '', suspended: false, suspensionReason: null });
  const newDriverChanges = changedRecords(before, withNewDriver);
  assert.equal(newDriverChanges.drivers.length, 1);
  after.drivers[0].licenseExpiry = '2032-01-01';
  assert.throws(() => changedRecords(before, after), { status: 503 });
});
