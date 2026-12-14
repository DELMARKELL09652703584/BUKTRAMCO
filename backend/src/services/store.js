import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { createSeedState } from '../data/seedState.js';
import { dispatchNotification } from './notificationService.js';

const DATA_DIR = path.join(env.backendRoot, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let memoryState = null;
let lastDbMtimeMs = null;
let writeChain = Promise.resolve();

export function getStorageMode() {
  return isSupabaseConfigured() ? 'supabase' : 'local-json';
}

async function ensureLocalState() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const stat = await fs.stat(DB_FILE).catch(() => null);
  if (memoryState && stat && stat.mtimeMs === lastDbMtimeMs) {
    return memoryState;
  }
  if (stat) {
    try {
      const raw = await fs.readFile(DB_FILE, 'utf8');
      memoryState = JSON.parse(raw);
      lastDbMtimeMs = stat.mtimeMs;
      return memoryState;
    } catch {
      // Fall through to clean re-seed when file is corrupted or unreadable
    }
  }
  memoryState = createSeedState();
  await fs.writeFile(DB_FILE, JSON.stringify(memoryState, null, 2), 'utf8');
  const freshStat = await fs.stat(DB_FILE).catch(() => null);
  lastDbMtimeMs = freshStat ? freshStat.mtimeMs : null;
  return memoryState;
}

async function persistLocalState(state) {
  memoryState = state;
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempFile, DB_FILE);
  const stat = await fs.stat(DB_FILE).catch(() => null);
  lastDbMtimeMs = stat ? stat.mtimeMs : null;
}

/**
 * Loads full state from Supabase when configured, or from local JSON store otherwise.
 */
export async function readState() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return ensureLocalState();
  }

  const [
    orgs, users, areas, stations, drivers, vehicles, policies,
    bookings, payments, remittances, sessions, downtime, feedback, notifications, auditLogs, governance,
  ] = await Promise.all([
    sb.from('organizations').select('*').order('id'),
    sb.from('app_users').select('*').order('id'),
    sb.from('service_areas').select('*').order('id'),
    sb.from('charging_stations').select('*').order('id'),
    sb.from('drivers').select('*').order('id'),
    sb.from('vehicles').select('*').order('id'),
    sb.from('range_guard_policies').select('*').eq('organization_id', 'ORG-001').maybeSingle(),
    sb.from('bookings').select('*').order('requested_at', { ascending: false }),
    sb.from('payments').select('*').order('created_at', { ascending: false }),
    sb.from('remittances').select('*').order('created_at', { ascending: false }),
    sb.from('charging_sessions').select('*').order('started_at', { ascending: false }),
    sb.from('downtime_records').select('*').order('started_at', { ascending: false }),
    sb.from('trip_feedback').select('*'),
    sb.from('notifications').select('*').order('created_at', { ascending: false }),
    sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80),
    sb.from('governance_settings').select('*').eq('organization_id', 'ORG-001').maybeSingle(),
  ]);

  const errors = [orgs, users, areas, stations, drivers, vehicles, bookings, payments, remittances, sessions, downtime, notifications, auditLogs]
    .map(r => r.error)
    .filter(Boolean);

  if (errors.length) {
    throw new Error(`Supabase query failed: ${errors[0].message}`);
  }

  const seed = createSeedState();
  const feedbackMap = new Map((feedback.data || []).map(f => [f.booking_id, { rating: f.rating, comment: f.comment }]));
  const stationMap = new Map((stations.data || []).map(s => [s.id, s.name]));
  const driverMap = new Map((drivers.data || []).map(d => [d.id, d.full_name]));

  return {
    organizations: (orgs.data || []).map(o => ({
      id: o.id, name: o.name, region: o.region, units: o.unit_count, members: o.member_count,
      status: o.pilot_status, scope: o.scope_label,
    })),
    users: (users.data || []).map(u => ({
      id: u.id, organizationId: u.organization_id, fullName: u.full_name, email: u.email,
      phoneMasked: u.phone_masked, role: u.role, driverId: u.driver_id,
      passwordHash: u.password_hash, ra10173ConsentAt: u.ra10173_consent_at, isActive: u.is_active,
    })),
    serviceAreas: (areas.data || []).map(a => ({
      id: a.id, organizationId: a.organization_id, name: a.name, municipality: a.municipality,
      authorityStatus: a.authority_status, authorityNote: a.authority_note,
      baseFarePhp: a.base_fare_php, perKmPhp: a.per_km_php, minFarePhp: a.min_fare_php,
      centerLat: Number(a.center_lat), centerLng: Number(a.center_lng), ltfrbConfirmed: a.ltfrb_confirmed,
    })),
    chargingStations: (stations.data || []).map(s => ({
      id: s.id, organizationId: s.organization_id, name: s.name, municipality: s.municipality,
      chargerType: s.charger_type, powerKw: s.power_kw, totalBays: s.total_bays,
      availableBays: s.available_bays, status: s.status, lng: Number(s.map_x), lat: Number(s.map_y),
    })),
    drivers: (drivers.data || []).map(d => ({
      id: d.id, organizationId: d.organization_id, name: d.full_name, licenseNo: d.license_no,
      phoneMasked: d.phone_masked, unit: d.assigned_vehicle_id, online: d.is_online,
      tripsToday: d.trips_today, earnings: d.earnings_today_php, rating: Number(d.rating),
    })),
    fleet: (vehicles.data || []).map(v => ({
      id: v.id, organizationId: v.organization_id, plate: v.plate_no, model: v.model,
      driverId: v.driver_id, driver: v.driver_name, status: v.status, battery: v.battery_pct,
      rangeKm: v.estimated_range_km, location: v.location_label, zone: v.zone,
      lat: Number(v.map_y), lng: Number(v.map_x),
      currentLat: Number(v.current_lat || 7.9064), currentLng: Number(v.current_lng || 125.0942),
      ltfrbCaseNo: v.ltfrb_case_no,
      franchiseStatus: v.franchise_status, meterCalibratedAt: v.meter_calibrated_at, tripId: v.active_trip_id,
    })),
    bookingSchedules: seed.bookingSchedules || [],
    driverAssignments: seed.driverAssignments || [],
    bookingResponses: seed.bookingResponses || [],
    bookingStatusHistory: seed.bookingStatusHistory || [],
    discountPolicies: seed.discountPolicies,
    gpsLogs: seed.gpsLogs,
    rangePolicy: policies.data ? {
      organizationId: policies.data.organization_id,
      pickupEstimateKm: policies.data.pickup_estimate_km,
      chargingAccessKm: policies.data.charging_access_km,
      reserveKm: policies.data.safety_reserve_km,
      lowBatteryThresholdPct: policies.data.low_battery_threshold_pct,
      updatedBy: policies.data.updated_by,
    } : seed.rangePolicy,
    bookings: (bookings.data || []).map(b => ({
      id: b.id, organizationId: b.organization_id, passengerUserId: b.passenger_user_id,
      passenger: b.passenger_name, passengerPhoneMasked: b.passenger_phone_masked,
      pickup: b.pickup_label, dropoff: b.dropoff_label, serviceAreaId: b.service_area_id,
      fare: b.final_fare_php ?? b.estimated_fare_php, meterFare: b.meter_fare_php,
      discount: b.authorized_discount_php, discountReason: b.discount_reason || 'None',
      status: b.status, stage: b.stage, channel: b.channel, payment: b.payment_method,
      requestedAt: new Date(b.requested_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
      requestedAtIso: b.requested_at, matchedAtIso: b.matched_at, acceptedAtIso: b.accepted_at,
      pickedUpAtIso: b.picked_up_at, tripStartedAtIso: b.trip_started_at, completedAtIso: b.completed_at,
      distanceKm: b.distance_km, etaMin: b.eta_min, rangeRequired: b.range_required_km,
      suggestedUnit: b.suggested_unit_id, unit: b.assigned_vehicle_id,
      driverId: b.assigned_driver_id, driver: b.assigned_driver_name,
      note: b.note, clientSyncId: b.client_sync_id, offlineBuffered: b.offline_buffered,
      feedback: feedbackMap.get(b.id) || null,
    })),
    ledger: (payments.data || []).map(p => ({
      id: p.id, organizationId: p.organization_id, trip: p.booking_id, driverId: p.driver_id,
      driver: p.driver_name, amount: p.amount_php, meterFare: p.meter_fare_php,
      discount: p.authorized_discount_php, method: p.method, paymentPhase: p.payment_phase,
      receiptRef: p.receipt_reference, driverReceiptVerified: p.driver_receipt_verified,
      status: p.status, verifiedBy: p.verified_by,
      time: new Date(p.created_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
    })),
    remittances: (remittances.data || []).map(r => ({
      id: r.id, organizationId: r.organization_id, driverId: r.driver_id, driverName: r.driver_name,
      shiftDate: r.shift_date, cashCollectedPhp: r.cash_collected_php, qrCollectedPhp: r.qr_collected_php,
      remittedAmountPhp: r.remitted_amount_php, referenceNo: r.reference_no, notes: r.notes,
      status: r.status, verifiedBy: r.verified_by, createdAt: r.created_at,
    })),
    chargingSessions: (sessions.data || []).map(c => ({
      id: c.id, organizationId: c.organization_id, vehicleId: c.vehicle_id, stationId: c.station_id,
      stationName: stationMap.get(c.station_id) || c.station_id,
      driverId: c.driver_id, driverName: driverMap.get(c.driver_id) || '',
      startBatteryPct: c.start_battery_pct, endBatteryPct: c.end_battery_pct,
      energyKwh: c.energy_kwh ? Number(c.energy_kwh) : null, status: c.status, notes: c.notes,
      startedAt: c.started_at, endedAt: c.ended_at,
    })),
    downtimeRecords: (downtime.data || []).map(d => ({
      id: d.id, organizationId: d.organization_id, vehicleId: d.vehicle_id, reason: d.reason,
      notes: d.notes, startedAt: d.started_at, resolvedAt: d.resolved_at, resolvedBy: d.resolved_by,
    })),
    notifications: (notifications.data || []).map(n => ({
      id: n.id, organizationId: n.organization_id, type: n.type, text: n.message, time: 'Recent',
    })),
    auditLogs: (auditLogs.data || []).map(a => ({
      id: a.id, organizationId: a.organization_id, actorUserId: a.actor_user_id,
      actorName: a.actor_name, actorRole: a.actor_role, action: a.action,
      entityType: a.entity_type, entityId: a.entity_id, details: a.details_json, createdAt: a.created_at,
    })),
    governance: governance.data ? {
      organizationId: governance.data.organization_id,
      phase1CashEnabled: governance.data.phase1_cash_enabled,
      phase1QrPhEnabled: governance.data.phase1_qrph_enabled,
      phase2Provider: governance.data.phase2_provider,
      phase2Approved: governance.data.phase2_approved,
      ltfrbRegionXConfirmed: governance.data.ltfrb_region_x_confirmed,
      manualDispatchFallback: governance.data.manual_dispatch_fallback,
      ra10173DpoContact: governance.data.ra10173_dpo_contact,
      updatedAt: governance.data.updated_at,
    } : seed.governance,
    activity: seed.activity,
  };
}

/**
 * Serialized state mutation wrapper.
 * Mutates in-memory/local JSON atomically, AND syncs changed entities to Supabase when configured.
 */
export function updateState(mutator) {
  const run = writeChain.then(async () => {
    const state = structuredClone(await readState());
    const result = await mutator(state);
    if (isSupabaseConfigured()) {
      await syncToSupabase(state);
    } else {
      await persistLocalState(state);
    }
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
}

export async function resetLocalDemoState() {
  const seed = createSeedState();
  if (!isSupabaseConfigured()) {
    await persistLocalState(seed);
  }
  return seed;
}

export async function exportBackupSnapshot() {
  const state = await readState();
  const payload = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    storageMode: getStorageMode(),
    data: state,
  };
  const sha256 = crypto.createHash('sha256').update(JSON.stringify(payload.data)).digest('hex');
  return { ...payload, checksumSha256: sha256 };
}

export async function restoreBackupSnapshot(snapshot) {
  if (!snapshot?.data || !Array.isArray(snapshot.data.fleet) || !Array.isArray(snapshot.data.bookings)) {
    throw new Error('Invalid backup snapshot structure.');
  }
  if (snapshot.checksumSha256) {
    const computed = crypto.createHash('sha256').update(JSON.stringify(snapshot.data)).digest('hex');
    if (computed !== snapshot.checksumSha256) {
      throw new Error('Backup integrity check failed (SHA-256 mismatch).');
    }
  }
  if (isSupabaseConfigured()) {
    await syncToSupabase(snapshot.data);
  } else {
    await persistLocalState(snapshot.data);
  }
  return snapshot.data;
}

export function pushAudit(state, actor, action, entityType, entityId, details = {}) {
  const nextNum = state.auditLogs.length + 1;
  const entry = {
    id: `AUD-${String(nextNum).padStart(3, '0')}-${Date.now().toString(36).slice(-4)}`,
    organizationId: actor?.organizationId || 'ORG-001',
    actorUserId: actor?.id || null,
    actorName: actor?.fullName || 'System',
    actorRole: actor?.role || 'system',
    action,
    entityType,
    entityId: entityId || null,
    details,
    createdAt: new Date().toISOString(),
  };
  state.auditLogs.unshift(entry);
  if (state.auditLogs.length > 200) state.auditLogs.length = 200;
  return entry;
}

export function pushNotification(state, type, text, organizationId = 'ORG-001', targetRole = 'all', targetUserId = null) {
  return dispatchNotification(state, { type, text, organizationId, targetRole, targetUserId });
}

async function syncToSupabase(state) {
  const sb = getSupabaseAdmin();
  if (!sb) return;

  await Promise.all([
    sb.from('organizations').upsert(state.organizations.map(o => ({
      id: o.id, name: o.name, region: o.region, unit_count: o.units, member_count: o.members,
      pilot_status: o.status, scope_label: o.scope,
    }))),
    sb.from('service_areas').upsert(state.serviceAreas.map(a => ({
      id: a.id, organization_id: a.organizationId, name: a.name, municipality: a.municipality,
      authority_status: a.authorityStatus, authority_note: a.authorityNote,
      base_fare_php: a.baseFarePhp, per_km_php: a.perKmPhp, min_fare_php: a.minFarePhp,
      center_lat: a.centerLat, center_lng: a.centerLng, ltfrb_confirmed: a.ltfrbConfirmed,
    }))),
    sb.from('charging_stations').upsert(state.chargingStations.map(s => ({
      id: s.id, organization_id: s.organizationId, name: s.name, municipality: s.municipality,
      charger_type: s.chargerType, power_kw: s.powerKw, total_bays: s.totalBays,
      available_bays: s.availableBays, status: s.status, map_x: s.lng, map_y: s.lat,
    }))),
    sb.from('drivers').upsert(state.drivers.map(d => ({
      id: d.id, organization_id: d.organizationId, full_name: d.name, license_no: d.licenseNo,
      phone_masked: d.phoneMasked, assigned_vehicle_id: d.unit, is_online: d.online,
      trips_today: d.tripsToday, earnings_today_php: d.earnings, rating: d.rating,
    }))),
    sb.from('vehicles').upsert(state.fleet.map(v => ({
      id: v.id, organization_id: v.organizationId, plate_no: v.plate, model: v.model,
      driver_id: v.driverId, driver_name: v.driver, status: v.status, battery_pct: v.battery,
      estimated_range_km: v.rangeKm, location_label: v.location, zone: v.zone,
      map_x: v.lng, map_y: v.lat, ltfrb_case_no: v.ltfrbCaseNo,
      franchise_status: v.franchiseStatus, meter_calibrated_at: v.meterCalibratedAt, active_trip_id: v.tripId,
    }))),
    sb.from('range_guard_policies').upsert({
      organization_id: state.rangePolicy.organizationId || 'ORG-001',
      pickup_estimate_km: state.rangePolicy.pickupEstimateKm,
      charging_access_km: state.rangePolicy.chargingAccessKm,
      safety_reserve_km: state.rangePolicy.reserveKm,
      low_battery_threshold_pct: state.rangePolicy.lowBatteryThresholdPct || 25,
      updated_by: state.rangePolicy.updatedBy || 'Dispatch',
    }),
    sb.from('governance_settings').upsert({
      organization_id: state.governance.organizationId || 'ORG-001',
      phase1_cash_enabled: state.governance.phase1CashEnabled,
      phase1_qrph_enabled: state.governance.phase1QrPhEnabled,
      phase2_provider: state.governance.phase2Provider,
      phase2_approved: state.governance.phase2Approved,
      ltfrb_region_x_confirmed: state.governance.ltfrbRegionXConfirmed,
      manual_dispatch_fallback: state.governance.manualDispatchFallback,
      ra10173_dpo_contact: state.governance.ra10173DpoContact,
    }),
    sb.from('bookings').upsert(state.bookings.map(b => ({
      id: b.id, organization_id: b.organizationId || 'ORG-001', passenger_user_id: b.passengerUserId,
      passenger_name: b.passenger, passenger_phone_masked: b.passengerPhoneMasked, channel: b.channel,
      pickup_label: b.pickup, dropoff_label: b.dropoff, service_area_id: b.serviceAreaId,
      distance_km: b.distanceKm, estimated_fare_php: b.fare, meter_fare_php: b.meterFare,
      authorized_discount_php: b.discount || 0, discount_reason: b.discountReason || 'None',
      final_fare_php: b.status === 'completed' ? b.fare : null, payment_method: b.payment,
      status: b.status, stage: b.stage, assigned_vehicle_id: b.unit, assigned_driver_id: b.driverId,
      assigned_driver_name: b.driver, suggested_unit_id: b.suggestedUnit,
      range_required_km: b.rangeRequired, eta_min: b.etaMin, note: b.note,
      client_sync_id: b.clientSyncId || null, offline_buffered: Boolean(b.offlineBuffered),
      requested_at: b.requestedAtIso || new Date().toISOString(),
      matched_at: b.matchedAtIso || null, accepted_at: b.acceptedAtIso || null,
      picked_up_at: b.pickedUpAtIso || null, trip_started_at: b.tripStartedAtIso || null,
      completed_at: b.completedAtIso || null,
    }))),
    sb.from('payments').upsert(state.ledger.map(p => ({
      id: p.id, organization_id: p.organizationId || 'ORG-001', booking_id: p.trip,
      driver_id: p.driverId, driver_name: p.driver,
      meter_fare_php: p.meterFare ?? p.amount, authorized_discount_php: p.discount || 0,
      amount_php: p.amount, method: p.method, payment_phase: p.paymentPhase || 'phase1_manual',
      receipt_reference: p.receiptRef || null, driver_receipt_verified: Boolean(p.driverReceiptVerified),
      status: p.status, verified_by: p.verifiedBy || null,
    }))),
    sb.from('remittances').upsert(state.remittances.map(r => ({
      id: r.id, organization_id: r.organizationId || 'ORG-001', driver_id: r.driverId,
      driver_name: r.driverName, shift_date: r.shiftDate, cash_collected_php: r.cashCollectedPhp,
      qr_collected_php: r.qrCollectedPhp, remitted_amount_php: r.remittedAmountPhp,
      reference_no: r.referenceNo, notes: r.notes, status: r.status, verified_by: r.verifiedBy,
    }))),
    sb.from('charging_sessions').upsert(state.chargingSessions.map(c => ({
      id: c.id, organization_id: c.organizationId || 'ORG-001', vehicle_id: c.vehicleId,
      station_id: c.stationId, driver_id: c.driverId, start_battery_pct: c.startBatteryPct,
      end_battery_pct: c.endBatteryPct, energy_kwh: c.energyKwh, status: c.status,
      notes: c.notes, started_at: c.startedAt, ended_at: c.endedAt,
    }))),
    sb.from('downtime_records').upsert(state.downtimeRecords.map(d => ({
      id: d.id, organization_id: d.organizationId || 'ORG-001', vehicle_id: d.vehicleId,
      reason: d.reason, notes: d.notes, started_at: d.startedAt,
      resolved_at: d.resolvedAt, resolved_by: d.resolvedBy,
    }))),
    sb.from('notifications').upsert(state.notifications.slice(0, 15).map(n => ({
      id: String(n.id), organization_id: n.organizationId || 'ORG-001', type: n.type, message: n.text,
    }))),
    sb.from('audit_logs').upsert(state.auditLogs.slice(0, 30).map(a => ({
      id: a.id, organization_id: a.organizationId || 'ORG-001', actor_user_id: a.actorUserId,
      actor_name: a.actorName, actor_role: a.actorRole, action: a.action,
      entity_type: a.entityType, entity_id: a.entityId, details_json: a.details || {},
      created_at: a.createdAt,
    }))),
  ]);
}
