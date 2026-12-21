import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { commitRidePayment } from '../src/services/store.js';

function migration(name) {
  return readFileSync(new URL('../supabase/' + name + '.sql', import.meta.url), 'utf8');
}

async function prepare(db) {
  // This disposable PostgreSQL instance has no Supabase Auth or PostGIS extensions.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create function auth.jwt() returns jsonb language sql as 'select null::jsonb';
    create function auth.uid() returns uuid language sql as 'select null::uuid';
  `);
  await db.exec(migration('001_schema').replace('create extension if not exists "pgcrypto";', ''));
  await db.exec(migration('002_rls_policies'));
  await db.exec(migration('002_rbac_10_roles').split('-- 3. Seed')[0]);
  await db.exec(migration('003_complete_operations'));
  const spatial = migration('004_postgis_spatial');
  for (const ddl of spatial.match(/create table if not exists public\.(gps_telemetry_logs|discount_policies)[^;]+;/g)) {
    await db.exec(ddl);
  }
  for (const name of ['005_driver_selection_scheduling', '006_card_payments', '007_gcash_payments',
    '008_checkout', '009_proposal_compliance', '010_trip_payments', '010_trip_payments']) {
    await db.exec(migration(name));
  }
  await db.exec(migration('003_seed'));
  await db.exec(`
    grant select on all tables in schema public to anon, authenticated;
    update public.bookings set status='in-progress', stage='in-progress', payment_method='GCash' where id='BK-2043';
    update public.vehicles set status='on-trip', active_trip_id='BK-2043' where id='EV-01';
  `);
  await db.exec(migration('011_api_privacy'));
}

// Use the production JSON mapping and the actual Postgres function without an HTTP service.
function adapter(db) {
  return { rpc: async (name, args) => {
    assert.equal(name, 'commit_ride_payment');
    const keys = ['fare', 'ride', 'vehicle', 'transition', 'audit_entry', 'notice'];
    const params = keys.map(key => args[key] == null ? null : JSON.stringify(args[key]));
    await db.query('select public.commit_ride_payment($1::jsonb,$2::jsonb,$3::jsonb,$4::jsonb,$5::jsonb,$6::jsonb)', params);
    return { error: null };
  } };
}

test('PostgreSQL commits a trip and fare together and accepts one matching settlement', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await prepare(db);
  const { rows } = await db.query(`select
    has_function_privilege('authenticated', 'public.commit_ride_payment(jsonb,jsonb,jsonb,jsonb,jsonb,jsonb)', 'EXECUTE') as direct,
    has_table_privilege('authenticated', 'public.payments', 'SELECT') as ledger,
    has_table_privilege('anon', 'public.support_tickets', 'SELECT') as tickets`);
  assert.deepEqual(rows[0], { direct: false, ledger: false, tickets: false });
  await db.exec('set role service_role');
  const rpc = adapter(db);
  const ride = { id: 'BK-2043', payment: 'GCash', discountReason: 'None', completedAtIso: new Date().toISOString() };
  const tx = {
    id: 'TX-9999', trip: ride.id, driverId: 'DRV-01', driver: 'Driver', amount: 180, meterFare: 180,
    method: 'GCash', paymentPhase: 'phase2_gateway', status: 'pending-verify', integritySig: 'fixture',
  };
  const completion = {
    ledger: [tx], bookings: [ride], fleet: [{ id: 'EV-01', battery: 55, rangeKm: 105, status: 'available' }],
    bookingStatusHistory: [{ id: 'HIST1', bookingId: ride.id, fromStatus: 'in-progress', toStatus: 'completed', changedByRole: 'driver' }],
    auditLogs: [{ id: 'LOG-FARE-1', actorName: 'Driver', actorRole: 'driver', action: 'booking.complete', entityType: 'booking' }],
    notifications: [{ id: 'NOTICE-TEST-1', type: 'invalid', text: 'Trip complete' }],
  };
  const status = async () => (await db.query("select status from public.bookings where id='BK-2043'")).rows[0].status;
  const payment = async () => (await db.query("select * from public.payments where booking_id='BK-2043'")).rows[0];

  // Trigger an error at the very last write. No partial fare or trip may survive.
  await assert.rejects(commitRidePayment(completion, rpc), /notifications_type_check/);
  assert.equal(await status(), 'in-progress');
  assert.equal(await payment(), undefined);
  completion.notifications[0].type = 'success';

  await db.exec('begin');
  await commitRidePayment({
    ...completion, bookings: [{ ...ride, payment: 'Cash' }],
    ledger: [{ ...tx, method: 'Cash', paymentPhase: 'phase1_manual', receiptRef: 'CASH-9999',
      driverReceiptVerified: true, status: 'reconciled' }],
  }, rpc);
  assert.equal((await payment()).status, 'reconciled');
  await db.exec('rollback');

  await commitRidePayment(completion, rpc);
  assert.equal(await status(), 'completed');
  assert.equal((await payment()).status, 'pending-verify');
  await assert.rejects(commitRidePayment(completion, rpc), /Ride or payment has changed/);
  await db.exec("update public.payments set checkout_id='cs_fixture', checkout_url_enc='encrypted' where id='TX-9999'");
  const verification = {
    bookings: [], fleet: [], bookingStatusHistory: [],
    ledger: [{ ...tx, status: 'reconciled', receiptRef: 'pay_fixture', verifiedBy: 'PayMongo',
      verifiedAt: new Date().toISOString(), checkoutId: 'cs_wrong' }],
    notifications: [{ id: 'NOTICE-TEST-2', type: 'success', text: 'Payment received' }],
    auditLogs: [{ ...completion.auditLogs[0], id: 'LOG-FARE-2', action: 'payment.webhook_reconcile' }],
  };
  await assert.rejects(commitRidePayment(verification, rpc), /Payment state changed/);
  verification.ledger[0].checkoutId = 'cs_fixture';
  await commitRidePayment(verification, rpc);
  assert.equal((await payment()).status, 'reconciled');
  assert.equal((await payment()).checkout_url_enc, null);
  await assert.rejects(commitRidePayment(verification, rpc), /Payment state changed/);
});
