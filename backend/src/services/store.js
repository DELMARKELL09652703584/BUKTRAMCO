import { isDeepStrictEqual } from 'node:util';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { createSeedState } from '../data/seedState.js';
import { closeRevokedSessions } from './wsHub.js';
import { dispatchNotification, notifyAfterSave } from './notificationService.js';

const DATA_DIR = path.join(env.backendRoot, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let memoryState = null;
let lastDbMtimeMs = null;
let writeChain = Promise.resolve();

export function getStorageMode() {
  return isSupabaseConfigured() ? 'supabase' : 'local-json';
}

async function ensureLocalState() {
  if (env.isTestRun) return memoryState ??= createSeedState();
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
      throw new Error('Local data could not be read. Restore a backup before continuing.');
    }
  }
  memoryState = createSeedState();
  await fs.writeFile(DB_FILE, JSON.stringify(memoryState, null, 2), 'utf8');
  const freshStat = await fs.stat(DB_FILE).catch(() => null);
  lastDbMtimeMs = freshStat ? freshStat.mtimeMs : null;
  return memoryState;
}

async function persistLocalState(state) {
  if (env.isTestRun) { memoryState = state; return; }
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempFile, DB_FILE);
  memoryState = state;
  const stat = await fs.stat(DB_FILE).catch(() => null);
  lastDbMtimeMs = stat ? stat.mtimeMs : null;
}

async function upsertRows(sb, table, rows, options) {
  if (!rows || (Array.isArray(rows) && rows.length === 0)) return;
  const { error } = await sb.from(table).upsert(rows, options);
  if (error) {
    if (String(error.message || '').includes('bookings_payment_method_check')) {
      throw new Error('Database schema needs backend/supabase/006_card_payments.sql applied in Supabase to support Debit Card and Credit Card bookings.');
    }
    throw new Error(`Supabase upsert on '${table}' failed: ${error.message}`);
  }
}

function isMissingTableError(err) {
  if (!err) return false;
  return err.code === '42P01'
    || err.code === 'PGRST205'
    || /could not find the table|does not exist|schema cache/i.test(err.message || '');
}

// During a rolling schema upgrade, let accounts sign in on the pre-009 schema.
// Never treat a network failure or an access error as an absent table.
export async function readDriverCompliance(db) {
  const result = await db.from('driver_compliance').select('*');
  if (['PGRST205', '42P01'].includes(result.error?.code)) return { data: [], unavailable: true };
  if (result.error) throw new Error('Could not read driver compliance.');
  return result;
}

async function safeSelect(queryPromise) {
  const res = await queryPromise;
  if (res?.error && (env.nodeEnv === 'production' || !isMissingTableError(res.error))) throw new Error('Could not read the required Supabase table.');
  if (res?.error && isMissingTableError(res.error)) {
    return { data: [] };
  }
  return res;
}

async function safeOptionalUpsert(sb, table, rows, options) {
  if (!rows || (Array.isArray(rows) && rows.length === 0)) return;
  try {
    await upsertRows(sb, table, rows, options);
  } catch (err) {
    if (env.nodeEnv === 'production' || !isMissingTableError(err)) throw err;
  }
}

export async function removeOptionalSavedPlace(userId, placeId) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { error } = await sb.from('passenger_saved_places').delete().eq('id', placeId).eq('user_id', userId);
  if (error && !isMissingTableError(error)) {
    throw new Error(error.message);
  }
}

export async function removeOptionalSavedCard(userId, cardId) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { error } = await sb.from('passenger_saved_cards').delete().eq('id', cardId).eq('user_id', userId);
  if (error && !isMissingTableError(error)) {
    throw new Error(error.message);
  }
}

export async function removeUserRow(userId) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { error } = await sb.from('app_users').delete().eq('id', userId);
  if (error) {
    throw new Error(`Supabase user delete failed: ${error.message}`);
  }
}

export async function clearSupabaseAuditLogs() {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const { error } = await sb.from('audit_logs').delete().neq('id', '');
  if (error) {
    throw new Error(`Supabase audit log clear failed: ${error.message}`);
  }
}

function accountFromRow(u) {
  return {
    id: u.id, organizationId: u.organization_id, fullName: u.full_name, email: u.email,
    phoneMasked: u.phone_masked, role: u.role, driverId: u.driver_id,
    passwordHash: u.password_hash, ra10173ConsentAt: u.ra10173_consent_at, isActive: u.is_active,
  };
}

export async function readAccount(userId) {
  const db = getSupabaseAdmin();
  if (!db) return (await ensureLocalState()).users.find(user => user.id === userId);
  const { data, error } = await db.from('app_users').select('*').eq('id', userId).maybeSingle();
  if (error) throw new Error('Account lookup unavailable.');
  return data ? accountFromRow(data) : null;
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
    bookings, schedules, assignments, responses, statusHistory,
    payments, remittances, sessions, downtime, discounts, gpsLogs,
    feedback, notifications, auditLogs, governance,
    supportTicketsRes, refundsRes, chargingExpensesRes, complianceRes, licenseRes, savedPlacesRes,
    bookingCardsRes, savedCardsRes, driverComplianceRes,
  ] = await Promise.all([
    sb.from('organizations').select('*').order('id'),
    sb.from('app_users').select('*').order('id'),
    sb.from('service_areas').select('*').order('id'),
    sb.from('charging_stations').select('*').order('id'),
    sb.from('drivers').select('*').order('id'),
    sb.from('vehicles').select('*').order('id'),
    sb.from('range_guard_policies').select('*').eq('organization_id', 'ORG-001').maybeSingle(),
    sb.from('bookings').select('*').order('requested_at', { ascending: false }),
    sb.from('booking_schedules').select('*').order('scheduled_start', { ascending: true }),
    sb.from('driver_assignments').select('*').order('created_at', { ascending: false }),
    sb.from('booking_responses').select('*').order('responded_at', { ascending: false }),
    sb.from('booking_status_history').select('*').order('changed_at', { ascending: false }).limit(200),
    sb.from('payments').select('*').order('created_at', { ascending: false }),
    sb.from('remittances').select('*').order('created_at', { ascending: false }),
    sb.from('charging_sessions').select('*').order('started_at', { ascending: false }),
    sb.from('downtime_records').select('*').order('started_at', { ascending: false }),
    sb.from('discount_policies').select('*').order('id'),
    sb.from('gps_telemetry_logs').select('*').order('recorded_at', { ascending: false }).limit(100),
    sb.from('trip_feedback').select('*'),
    sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(40),
    sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80),
    sb.from('governance_settings').select('*').eq('organization_id', 'ORG-001').maybeSingle(),
    safeSelect(sb.from('support_tickets').select('*').order('created_at', { ascending: false })),
    safeSelect(sb.from('payment_refunds').select('*').order('created_at', { ascending: false })),
    safeSelect(sb.from('charging_expenses').select('*').order('created_at', { ascending: false })),
    safeSelect(sb.from('vehicle_compliance').select('*')),
    safeSelect(sb.from('platform_licenses').select('*').eq('organization_id', 'ORG-001').maybeSingle()),
    safeSelect(sb.from('passenger_saved_places').select('*').order('created_at', { ascending: false })),
    safeSelect(sb.from('booking_payment_cards').select('*')),
    safeSelect(sb.from('passenger_saved_cards').select('*').order('created_at', { ascending: false })),
    readDriverCompliance(sb),
  ]);

  const errors = [
    orgs, users, areas, stations, drivers, vehicles, policies,
    bookings, schedules, assignments, responses, statusHistory,
    payments, remittances, sessions, downtime, discounts, gpsLogs,
    feedback, notifications, auditLogs, governance,
  ]
    .map(r => r.error)
    .filter(Boolean);

  if (errors.length) {
    throw new Error(`Supabase query failed: ${errors[0].message}`);
  }

  const seed = createSeedState();
  const feedbackMap = new Map((feedback.data || []).map(f => [f.booking_id, { rating: f.rating, comment: f.comment }]));
  const stationMap = new Map((stations.data || []).map(s => [s.id, s.name]));
  const driverMap = new Map((drivers.data || []).map(d => [d.id, d.full_name]));
  const vehicleRows = vehicles.data || [];
  const vehicleMap = new Map(vehicleRows.map(v => [v.id, v]));
  const complianceMap = new Map((complianceRes?.data || []).map(c => [c.vehicle_id, c]));
  const driverComplianceMap = new Map((driverComplianceRes?.data || []).map(c => [c.driver_id, c]));
  const bookingCardMap = new Map((bookingCardsRes?.data || []).map(c => [c.booking_id, c]));

  return {
    driverComplianceAvailable: !driverComplianceRes.unavailable,
    organizations: (orgs.data || []).map(o => ({
      id: o.id, name: o.name, region: o.region, units: o.unit_count, members: o.member_count,
      status: o.pilot_status, scope: o.scope_label,
    })),
    users: (users.data || []).map(accountFromRow),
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
    drivers: (drivers.data || []).map(d => {
      const assignedVehicle = vehicleMap.get(d.assigned_vehicle_id);
      const comp = driverComplianceMap.get(d.id);
      return {
        id: d.id,
        organizationId: d.organization_id,
        name: d.full_name,
        licenseNo: d.license_no,
        licenseExpiry: comp?.license_expiry || '',
        accreditationNo: comp?.accreditation_no || `BKM-ACC-${String(d.id).replace('DRV-', '')}`,
        accreditationExpiry: comp?.accreditation_expiry || '',
        suspended: Boolean(comp?.suspended ?? d.status === 'suspended'),
        suspensionReason: comp?.suspension_reason || null,
        phoneMasked: d.phone_masked,
        unit: d.assigned_vehicle_id,
        online: d.is_online,
        status: d.status || assignedVehicle?.status || (d.is_online ? 'available' : 'offline'),
        battery: assignedVehicle?.battery_pct ?? 80,
        badgeLabel: d.badge_label || 'VERIFIED DRIVER',
        avatarColor: d.avatar_color || '#184a3a',
        availableFrom: String(d.available_from || '05:00').slice(0, 5),
        availableUntil: String(d.available_until || '22:00').slice(0, 5),
        tripsToday: d.trips_today,
        earnings: d.earnings_today_php,
        rating: Number(d.rating),
        shiftStartedAt: d.shift_started_at || null,
      };
    }),
    fleet: vehicleRows.map(v => {
      const comp = complianceMap.get(v.id);
      return {
        id: v.id, organizationId: v.organization_id, plate: v.plate_no, model: v.model,
        driverId: v.driver_id, driver: v.driver_name, status: v.status, battery: v.battery_pct,
        rangeKm: v.estimated_range_km, location: v.location_label, zone: v.zone,
        lat: Number(v.map_y), lng: Number(v.map_x),
        currentLat: Number(v.current_lat || 7.9064), currentLng: Number(v.current_lng || 125.0942),
        ltfrbCaseNo: v.ltfrb_case_no,
        franchiseStatus: v.franchise_status, meterCalibratedAt: v.meter_calibrated_at, tripId: v.active_trip_id,
        odometerKm: comp?.odometer_km ?? 0,
        insuranceExpiry: comp?.insurance_expiry || '',
        registrationExpiry: comp?.registration_expiry || '',
        lastInspectionAt: comp?.last_inspection_at || '',
        repairHistory: comp?.repair_history_json || [],
      };
    }),
    discountPolicies: (discounts.data || []).map(d => ({
      id: d.id, organizationId: d.organization_id, name: d.name,
      discountPct: d.discount_pct, requiresIdCheck: d.requires_id_check, isActive: d.is_active,
    })),
    gpsLogs: (gpsLogs.data || []).map(g => ({
      id: g.id, organizationId: g.organization_id, vehicleId: g.vehicle_id, driverId: g.driver_id,
      lat: Number(g.lat), lng: Number(g.lng), speedKph: Number(g.speed_kph || 0), recordedAt: g.recorded_at,
    })),
    bookingSchedules: (schedules.data || []).map(s => ({
      id: s.id, organizationId: s.organization_id, bookingId: s.booking_id,
      driverId: s.driver_id, vehicleId: s.vehicle_id,
      scheduledStart: s.scheduled_start, scheduledEnd: s.scheduled_end,
      scheduleStatus: s.schedule_status, createdAt: s.created_at,
    })),
    driverAssignments: (assignments.data || []).map(a => ({
      id: a.id, organizationId: a.organization_id, bookingId: a.booking_id,
      driverId: a.driver_id, vehicleId: a.vehicle_id, assignmentMode: a.assignment_mode,
      assignedByUserId: a.assigned_by_user_id, assignedByRole: a.assigned_by_role, createdAt: a.created_at,
    })),
    bookingResponses: (responses.data || []).map(r => ({
      id: r.id, organizationId: r.organization_id, bookingId: r.booking_id,
      driverId: r.driver_id, response: r.response, reason: r.reason || '', respondedAt: r.responded_at,
    })),
    bookingStatusHistory: (statusHistory.data || []).map(h => ({
      id: h.id, organizationId: h.organization_id, bookingId: h.booking_id,
      fromStatus: h.from_status, toStatus: h.to_status,
      changedByUserId: h.changed_by_user_id, changedByRole: h.changed_by_role,
      note: h.note || '', changedAt: h.changed_at,
    })),
    rangePolicy: policies.data ? {
      organizationId: policies.data.organization_id,
      pickupEstimateKm: policies.data.pickup_estimate_km,
      chargingAccessKm: policies.data.charging_access_km,
      reserveKm: policies.data.safety_reserve_km,
      lowBatteryThresholdPct: policies.data.low_battery_threshold_pct,
      updatedBy: policies.data.updated_by,
    } : seed.rangePolicy,
    bookings: (bookings.data || []).map(b => {
      const assignedVehicle = vehicleMap.get(b.assigned_vehicle_id);
      const cardMeta = bookingCardMap.get(b.id);
      const resolvedPayment = cardMeta?.card_brand === 'GCash' ? 'GCash' : b.payment_method;
      const latestHistory = (statusHistory.data || []).find(h => h.booking_id === b.id);
      const isTimedOutFallback = b.status === 'declined' && latestHistory?.to_status === 'timed_out';
      return {
        id: b.id, organization_id: undefined,
        organizationId: b.organization_id, passengerUserId: b.passenger_user_id,
        passenger: b.passenger_name, passengerPhoneMasked: b.passenger_phone_masked,
        pickup: b.pickup_label, dropoff: b.dropoff_label, serviceAreaId: b.service_area_id,
        fare: b.final_fare_php ?? b.estimated_fare_php, meterFare: b.meter_fare_php,
        discount: b.authorized_discount_php, discountReason: b.discount_reason || 'None',
        status: isTimedOutFallback ? 'timed_out' : b.status,
        stage: isTimedOutFallback ? 'timed_out' : b.stage,
        channel: b.channel, payment: resolvedPayment,
        cardBrand: cardMeta?.card_brand || null,
        cardLast4: cardMeta?.card_last4 || null,
        requestedAt: new Date(b.requested_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
        requestedAtIso: b.requested_at, scheduledAtIso: b.scheduled_at, isScheduled: Boolean(b.is_scheduled),
        selectedDriverId: b.selected_driver_id || null,
        driverResponse: isTimedOutFallback ? 'timed_out' : (b.driver_response || 'pending'),
        driverRespondedAtIso: b.driver_responded_at || null,
        assignmentMode: b.assignment_mode || 'passenger_selected',
        matchedAtIso: b.matched_at, acceptedAtIso: b.accepted_at,
        pickedUpAtIso: b.picked_up_at, tripStartedAtIso: b.trip_started_at, completedAtIso: b.completed_at,
        distanceKm: b.distance_km, etaMin: b.eta_min, rangeRequired: b.range_required_km,
        suggestedUnit: b.suggested_unit_id, unit: b.assigned_vehicle_id,
        vehicleModel: assignedVehicle?.model || null,
        vehiclePlate: assignedVehicle?.plate_no || null,
        driverId: b.assigned_driver_id, driver: b.assigned_driver_name,
        note: b.note, clientSyncId: b.client_sync_id, offlineBuffered: b.offline_buffered,
        feedback: feedbackMap.get(b.id) || null,
      };
    }),
    ledger: (payments.data || []).map(p => ({
      id: p.id, organizationId: p.organization_id, trip: p.booking_id, driverId: p.driver_id,
      driver: p.driver_name, amount: p.amount_php, meterFare: p.meter_fare_php,
      discount: p.authorized_discount_php, method: p.method, paymentPhase: p.payment_phase,
      receiptRef: p.receipt_reference, driverReceiptVerified: p.driver_receipt_verified,
      status: p.status, verifiedBy: p.verified_by, verifiedAt: p.verified_at,
      checkoutId: p.checkout_id, checkoutUrlEnc: p.checkout_url_enc, integritySig: p.integrity_sig,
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
    supportTickets: (supportTicketsRes?.data || []).map(t => ({
      id: t.id, organizationId: t.organization_id, requesterUserId: t.requester_user_id,
      requesterName: t.requester_name, requesterRole: t.requester_role, bookingId: t.booking_id,
      category: t.category, priority: t.priority, subject: t.subject, description: t.description,
      status: t.status, assignedToRole: t.assigned_to_role, resolutionNote: t.resolution_note,
      resolvedBy: t.resolved_by, createdAt: t.created_at, updatedAt: t.updated_at,
    })),
    refunds: (refundsRes?.data || []).map(r => ({
      id: r.id, organizationId: r.organization_id, paymentId: r.payment_id, tripId: r.trip_id,
      driverName: r.driver_name, amountPhp: r.amount_php, reason: r.reason, refundedBy: r.refunded_by,
      createdAt: r.created_at,
    })),
    chargingExpenses: (chargingExpensesRes?.data || []).map(e => ({
      id: e.id, organizationId: e.organization_id, vehicleId: e.vehicle_id, stationName: e.station_name,
      energyKwh: Number(e.energy_kwh || 0), amountPhp: e.amount_php, referenceNo: e.reference_no || '',
      notes: e.notes || '', recordedBy: e.recorded_by, createdAt: e.created_at,
    })),
    savedPlaces: (savedPlacesRes?.data || []).map(p => ({
      id: p.id, userId: p.user_id, label: p.label, address: p.address,
    })),
    savedCards: (savedCardsRes?.data || []).map(c => ({
      id: c.id,
      userId: c.user_id,
      cardType: c.card_brand === 'GCash' ? 'GCash' : c.card_type,
      cardBrand: c.card_brand,
      cardLast4: c.card_last4 || null,
      gcashPhoneMasked: c.card_brand === 'GCash' ? (c.card_last4 ? `•••• ${c.card_last4}` : null) : null,
      label: c.label,
      isDefault: Boolean(c.is_default),
    })),
    licensing: licenseRes?.data ? {
      organizationId: licenseRes.data.organization_id,
      planName: licenseRes.data.plan_name,
      status: licenseRes.data.status,
      licensedUnits: licenseRes.data.licensed_units,
      billingCycle: licenseRes.data.billing_cycle,
      licenseKey: licenseRes.data.license_key,
      expiresAt: licenseRes.data.expires_at || '',
      updatedBy: licenseRes.data.updated_by || 'System Technical Admin',
    } : seed.licensing,
    notifications: (notifications.data || []).map(n => ({
      id: n.id,
      organizationId: n.organization_id,
      type: n.type,
      targetRole: n.target_role || 'all',
      targetUserId: n.target_user_id || null,
      read: Boolean(n.is_read), readBy: n.read_by || [],
      text: n.message,
      createdAt: n.created_at,
      time: new Date(n.created_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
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
    activity: [],
  };
}

/**
 * Serialized state mutation wrapper.
 * Mutates in-memory/local JSON atomically, AND syncs changed entities to Supabase when configured.
 */
export function updateState(mutator) {
  const run = writeChain.then(async () => {
    const original = await readState();
    const state = structuredClone(original);
    const previous = new Set(state.notifications.map(n => n.id));
    const result = await mutator(state);
    if (result?.error || result?.deduplicated) return result;
    if (isSupabaseConfigured()) {
      const changes = changedRecords(original, state);
      if (changes.ledger.length === 1 && (result?.payment || result?.tx)) {
        await commitRidePayment(changes);
      } else if (!result?.checkoutUrl) {
        // Checkout creation has its own conditional database claim.
        await syncToSupabase(changes);
      }
    } else {
      await persistLocalState(state);
    }
    if (!isDeepStrictEqual(original.users, state.users)) closeRevokedSessions(state.users);
    for (const n of state.notifications) {
      if (!previous.has(n.id)) notifyAfterSave(n);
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
  closeRevokedSessions(snapshot.data.users || []);
  return snapshot.data;
}

export function pushAudit(state, actor, action, entityType, entityId, details = {}) {
  const entry = {
    id: 'AUD-' + crypto.randomUUID(),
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

// A GPS ping must never rewrite a stale payment, profile or password. Deletions
// retain their dedicated, user-scoped handlers. Backups still use the full snapshot.
export function changedRecords(previous, current) {
  const changed = {};
  for (const [key, values] of Object.entries(current)) {
    if (Array.isArray(values)) {
      const prior = new Map((previous[key] || []).map(row => [row.id, row]));
      changed[key] = values.filter(row => !row.id || !isDeepStrictEqual(row, prior.get(row.id)));
    } else if (!isDeepStrictEqual(values, previous[key])) {
      changed[key] = values;
    }
  }
  if (previous.driverComplianceAvailable === false) {
    changed.driverComplianceAvailable = false;
    const existing = new Map(previous.drivers.map(driver => [driver.id, driver]));
    for (const driver of changed.drivers) {
      const prior = existing.get(driver.id);
      const fields = ['accreditationNo', 'licenseExpiry', 'accreditationExpiry', 'suspended', 'suspensionReason'];
      const changedCompliance = prior
        ? fields.some(field => driver[field] !== prior[field])
        : Boolean(driver.licenseExpiry || driver.accreditationExpiry || driver.suspended || driver.suspensionReason);
      if (changedCompliance) {
        throw Object.assign(new Error('Driver compliance changes require the database upgrade.'), { status: 503 });
      }
    }
  }
  return changed;
}

function historyRow(h) {
  return {
    id: h.id, organization_id: h.organizationId || 'ORG-001', booking_id: h.bookingId,
    from_status: h.fromStatus || null, to_status: h.toStatus,
    changed_by_user_id: h.changedByUserId || null, changed_by_role: h.changedByRole,
    note: h.note || null, changed_at: h.changedAt || new Date().toISOString(),
  };
}

function paymentRow(p) {
  return {
    id: p.id, organization_id: p.organizationId || 'ORG-001', booking_id: p.trip,
    driver_id: p.driverId || null, driver_name: p.driver,
    meter_fare_php: Math.round(Number(p.meterFare ?? p.amount ?? 0)),
    authorized_discount_php: Math.round(Number(p.discount || 0)),
    amount_php: Math.round(Number(p.amount ?? 0)), method: p.method,
    payment_phase: p.paymentPhase || 'phase1_manual',
    receipt_reference: p.receiptRef || null, driver_receipt_verified: Boolean(p.driverReceiptVerified),
    status: p.status, verified_by: p.verifiedBy || null, verified_at: p.verifiedAt || null,
    ...(p.integritySig ? { integrity_sig: p.integritySig } : {}),
    ...(p.checkoutId ? { checkout_id: p.checkoutId, checkout_url_enc: p.checkoutUrlEnc } : {}),
  };
}

function notificationRow(n) {
  return {
    id: String(n.id), organization_id: n.organizationId || 'ORG-001', type: n.type,
    target_role: n.targetRole || 'all', target_user_id: n.targetUserId || null,
    message: n.text, is_read: Boolean(n.read), read_by: n.readBy || [], created_at: n.createdAt || new Date().toISOString(),
  };
}

async function upsertNotifications(db, notices) {
  if (!notices.length) return;
  const rows = notices.map(notificationRow);
  if (!rows.some(row => row.read_by.length)) {
    // New messages can rely on the column default. This also preserves existing
    // read receipts when an older deployment updates an unrelated field.
    return upsertRows(db, 'notifications', rows.map(({ read_by: _readBy, ...row }) => row));
  }
  return upsertRows(db, 'notifications', rows);
}

function auditRow(a) {
  return {
    id: a.id, organization_id: a.organizationId || 'ORG-001', actor_user_id: a.actorUserId || null,
    actor_name: a.actorName, actor_role: a.actorRole, action: a.action,
    entity_type: a.entityType, entity_id: a.entityId || null, details_json: a.details || {},
    created_at: a.createdAt || new Date().toISOString(),
  };
}

// Complete a trip or verify an existing payment through one PostgreSQL transaction.
export async function commitRidePayment(changes, db = getSupabaseAdmin()) {
  const [payment] = changes.ledger;
  const [booking] = changes.bookings;
  const [unit] = changes.fleet;
  const [transition] = changes.bookingStatusHistory;
  const { error } = await db.rpc('commit_ride_payment', {
    fare: paymentRow(payment),
    ride: booking ? {
      id: booking.id, payment: booking.payment, discountReason: booking.discountReason,
      completedAtIso: booking.completedAtIso, offlineBuffered: Boolean(booking.offlineBuffered),
      cardBrand: booking.cardBrand, cardLast4: booking.cardLast4,
    } : null,
    vehicle: unit ? { id: unit.id, status: unit.status, battery: unit.battery, rangeKm: unit.rangeKm } : null,
    transition: transition ? historyRow(transition) : null,
    audit_entry: auditRow(changes.auditLogs[0]),
    notice: notificationRow(changes.notifications[0]),
  });
  if (error) {
    if (error.code === 'PGRST202') {
      throw Object.assign(new Error('Settlement unavailable. Contact dispatch before collecting a payment.'), { status: 503 });
    }
    const conflict = ['23505', '23514', 'P0002'].includes(error.code);
    const problem = new Error(conflict ? 'Ride or receipt changed. Refresh the trip before retrying.' : 'Payment could not be recorded.');
    problem.status = conflict ? 409 : 503;
    throw problem;
  }
}

/** Persist rows in parent-first foreign key order. */
export async function syncToSupabase(state, sb = getSupabaseAdmin()) {
  if (!sb) return;

  // Stage 1: Organizations
  await upsertRows(sb, 'organizations', (state.organizations || []).map(o => ({
    id: o.id, name: o.name, region: o.region, unit_count: o.units, member_count: o.members,
    pilot_status: o.status, scope_label: o.scope,
  })));

  // Stage 2: Core reference entities per organization
  await Promise.all([
    upsertRows(sb, 'service_areas', (state.serviceAreas || []).map(a => ({
      id: a.id, organization_id: a.organizationId, name: a.name, municipality: a.municipality,
      authority_status: a.authorityStatus, authority_note: a.authorityNote,
      base_fare_php: a.baseFarePhp, per_km_php: a.perKmPhp, min_fare_php: a.minFarePhp,
      center_lat: a.centerLat, center_lng: a.centerLng, ltfrb_confirmed: a.ltfrbConfirmed,
    }))),
    upsertRows(sb, 'charging_stations', (state.chargingStations || []).map(s => ({
      id: s.id, organization_id: s.organizationId, name: s.name, municipality: s.municipality,
      charger_type: s.chargerType, power_kw: s.powerKw, total_bays: s.totalBays,
      available_bays: s.availableBays, status: s.status, map_x: s.lng, map_y: s.lat,
    }))),
    upsertRows(sb, 'drivers', (state.drivers || []).map(d => ({
      id: d.id, organization_id: d.organizationId, full_name: d.name, license_no: d.licenseNo,
      phone_masked: d.phoneMasked, assigned_vehicle_id: d.unit || null, is_online: Boolean(d.online),
      status: d.status || (d.online ? 'available' : 'offline'),
      avatar_color: d.avatarColor || '#184a3a',
      badge_label: d.badgeLabel || 'VERIFIED DRIVER',
      available_from: d.availableFrom || '05:00',
      available_until: d.availableUntil || '22:00',
      shift_started_at: d.shiftStartedAt || null,
      trips_today: d.tripsToday || 0, earnings_today_php: d.earnings || 0, rating: d.rating || 4.9,
    }))),
    upsertRows(sb, 'range_guard_policies', state.rangePolicy ? {
      organization_id: state.rangePolicy.organizationId || 'ORG-001',
      pickup_estimate_km: state.rangePolicy.pickupEstimateKm,
      charging_access_km: state.rangePolicy.chargingAccessKm,
      safety_reserve_km: state.rangePolicy.reserveKm,
      low_battery_threshold_pct: state.rangePolicy.lowBatteryThresholdPct || 25,
      updated_by: state.rangePolicy.updatedBy || 'Dispatch',
    } : null),
    upsertRows(sb, 'governance_settings', state.governance ? {
      organization_id: state.governance.organizationId || 'ORG-001',
      phase1_cash_enabled: state.governance.phase1CashEnabled,
      phase1_qrph_enabled: state.governance.phase1QrPhEnabled,
      phase2_provider: state.governance.phase2Provider,
      phase2_approved: state.governance.phase2Approved,
      ltfrb_region_x_confirmed: state.governance.ltfrbRegionXConfirmed,
      manual_dispatch_fallback: state.governance.manualDispatchFallback,
      ra10173_dpo_contact: state.governance.ra10173DpoContact,
    } : null),
    upsertRows(sb, 'discount_policies', (state.discountPolicies || []).map(d => ({
      id: d.id, organization_id: d.organizationId || 'ORG-001', name: d.name,
      discount_pct: d.discountPct, requires_id_check: Boolean(d.requiresIdCheck), is_active: Boolean(d.isActive),
    }))),
  ]);

  // Stage 3: Vehicles & App Users
  await Promise.all([
    upsertRows(sb, 'vehicles', (state.fleet || []).map(v => ({
      id: v.id, organization_id: v.organizationId, plate_no: v.plate, model: v.model,
      driver_id: v.driverId || null, driver_name: v.driver, status: v.status, battery_pct: v.battery,
      estimated_range_km: v.rangeKm, location_label: v.location, zone: v.zone,
      map_x: v.lng, map_y: v.lat, current_lat: v.currentLat || 7.9064, current_lng: v.currentLng || 125.0942,
      ltfrb_case_no: v.ltfrbCaseNo, franchise_status: v.franchiseStatus,
      meter_calibrated_at: v.meterCalibratedAt || null, active_trip_id: v.tripId || null,
    }))),
    upsertRows(sb, 'app_users', (state.users || []).map(u => ({
      id: u.id, organization_id: u.organizationId || 'ORG-001', full_name: u.fullName,
      email: u.email, phone_masked: u.phoneMasked || null, role: u.role,
      driver_id: u.driverId || null, password_hash: u.passwordHash,
      ra10173_consent_at: u.ra10173ConsentAt || null, is_active: u.isActive !== false,
    }))),
  ]);

  const bookingRows = (state.bookings || []).map(b => ({
    id: b.id, organization_id: b.organizationId || 'ORG-001', passenger_user_id: b.passengerUserId || null,
    passenger_name: b.passenger, passenger_phone_masked: b.passengerPhoneMasked || null, channel: b.channel,
    pickup_label: b.pickup, dropoff_label: b.dropoff, service_area_id: b.serviceAreaId || null,
    distance_km: b.distanceKm || 5, estimated_fare_php: b.fare || 60, meter_fare_php: b.meterFare ?? null,
    authorized_discount_php: b.discount || 0, discount_reason: b.discountReason || 'None',
    final_fare_php: b.status === 'completed' ? b.fare : null, payment_method: b.payment || 'Cash',
    status: b.status, stage: b.stage || b.status, assigned_vehicle_id: b.unit || null,
    assigned_driver_id: b.driverId || null, assigned_driver_name: b.driver || null,
    suggested_unit_id: b.suggestedUnit || null,
    selected_driver_id: b.selectedDriverId || null,
    scheduled_at: b.scheduledAtIso || null,
    is_scheduled: Boolean(b.isScheduled),
    driver_response: b.driverResponse || 'pending',
    driver_responded_at: b.driverRespondedAtIso || null,
    assignment_mode: b.assignmentMode || 'passenger_selected',
    range_required_km: b.rangeRequired ?? null, eta_min: b.etaMin ?? null, note: b.note || null,
    client_sync_id: b.clientSyncId || null, offline_buffered: Boolean(b.offlineBuffered),
    requested_at: b.requestedAtIso || new Date().toISOString(),
    matched_at: b.matchedAtIso || null, accepted_at: b.acceptedAtIso || null,
    picked_up_at: b.pickedUpAtIso || null, trip_started_at: b.tripStartedAtIso || null,
    completed_at: b.completedAtIso || null,
  }));

  // Stage 4: Operational parents (bookings, remittances, sessions, downtime, GPS logs)
  async function upsertBookingsCompat() {
    try {
      await upsertRows(sb, 'bookings', bookingRows);
    } catch (err) {
      if (!/bookings_status_check|bookings_stage_check|bookings_driver_response_check|check constraint/i.test(String(err.message || ''))) throw err;
      const fallbackRows = bookingRows.map(r => ({
        ...r,
        status: r.status === 'timed_out' ? 'declined' : r.status,
        stage: r.stage === 'timed_out' ? 'declined' : r.stage,
        driver_response: r.driver_response === 'timed_out' ? 'declined' : r.driver_response,
      }));
      await upsertRows(sb, 'bookings', fallbackRows);
    }
  }

  async function upsertResponsesCompat() {
    const rows = (state.bookingResponses || []).map(r => ({
      id: r.id, organization_id: r.organizationId || 'ORG-001', booking_id: r.bookingId,
      driver_id: r.driverId, response: r.response, reason: r.reason || null,
      responded_at: r.respondedAt || new Date().toISOString(),
    }));
    try {
      await upsertRows(sb, 'booking_responses', rows);
    } catch (err) {
      if (!/booking_responses_response_check|check constraint/i.test(String(err.message || ''))) throw err;
      await upsertRows(sb, 'booking_responses', rows.map(r => ({
        ...r,
        response: r.response === 'timed_out' ? 'declined' : r.response,
      })));
    }
  }

  await Promise.all([
    upsertBookingsCompat(),
    upsertRows(sb, 'remittances', (state.remittances || []).map(r => ({
      id: r.id, organization_id: r.organizationId || 'ORG-001', driver_id: r.driverId,
      driver_name: r.driverName, shift_date: r.shiftDate, cash_collected_php: r.cashCollectedPhp,
      qr_collected_php: r.qrCollectedPhp, remitted_amount_php: r.remittedAmountPhp,
      reference_no: r.referenceNo || null, notes: r.notes || null, status: r.status, verified_by: r.verifiedBy || null,
    }))),
    upsertRows(sb, 'charging_sessions', (state.chargingSessions || []).map(c => ({
      id: c.id, organization_id: c.organizationId || 'ORG-001', vehicle_id: c.vehicleId,
      station_id: c.stationId, driver_id: c.driverId || null, start_battery_pct: c.startBatteryPct,
      end_battery_pct: c.endBatteryPct ?? null, energy_kwh: c.energyKwh ?? null, status: c.status,
      notes: c.notes || null, started_at: c.startedAt, ended_at: c.endedAt || null,
    }))),
    upsertRows(sb, 'downtime_records', (state.downtimeRecords || []).map(d => ({
      id: d.id, organization_id: d.organizationId || 'ORG-001', vehicle_id: d.vehicleId,
      reason: d.reason, notes: d.notes, started_at: d.startedAt,
      resolved_at: d.resolvedAt || null, resolved_by: d.resolvedBy || null,
    }))),
    upsertRows(sb, 'gps_telemetry_logs', (state.gpsLogs || []).slice(0, 60).map(g => ({
      id: g.id, organization_id: g.organizationId || 'ORG-001', vehicle_id: g.vehicleId,
      driver_id: g.driverId || null, lat: g.lat, lng: g.lng, speed_kph: g.speedKph || 0,
      recorded_at: g.recordedAt || new Date().toISOString(),
    }))),
  ]);

  // Stage 5: Booking children, ledger, feedback, notifications & audit logs
  const feedbackRows = (state.bookings || [])
    .filter(b => b.feedback && Number.isFinite(Number(b.feedback.rating)))
    .map(b => ({
      id: `FB-${b.id}`,
      organization_id: b.organizationId || 'ORG-001',
      booking_id: b.id,
      passenger_user_id: b.passengerUserId || null,
      rating: Number(b.feedback.rating),
      comment: b.feedback.comment || '',
    }));

  await Promise.all([
    upsertRows(sb, 'booking_schedules', (state.bookingSchedules || []).map(s => ({
      id: s.id, organization_id: s.organizationId || 'ORG-001', booking_id: s.bookingId,
      driver_id: s.driverId, vehicle_id: s.vehicleId,
      scheduled_start: s.scheduledStart, scheduled_end: s.scheduledEnd, schedule_status: s.scheduleStatus,
    }))),
    upsertRows(sb, 'driver_assignments', (state.driverAssignments || []).map(a => ({
      id: a.id, organization_id: a.organizationId || 'ORG-001', booking_id: a.bookingId,
      driver_id: a.driverId, vehicle_id: a.vehicleId || null, assignment_mode: a.assignmentMode,
      assigned_by_user_id: a.assignedByUserId || null, assigned_by_role: a.assignedByRole,
      created_at: a.createdAt || new Date().toISOString(),
    }))),
    upsertResponsesCompat(),
    upsertRows(sb, 'booking_status_history', (state.bookingStatusHistory || []).slice(0, 100).map(historyRow)),
    upsertRows(sb, 'payments', (state.ledger || []).map(paymentRow)),
    upsertRows(sb, 'trip_feedback', feedbackRows, { onConflict: 'booking_id' }),
    upsertNotifications(sb, (state.notifications || []).slice(0, 40)),
    upsertRows(sb, 'audit_logs', (state.auditLogs || []).slice(0, 40).map(auditRow)),
  ]);

  await Promise.all([
    safeOptionalUpsert(sb, 'support_tickets', (state.supportTickets || []).map(t => ({
      id: t.id, organization_id: t.organizationId || 'ORG-001', requester_user_id: t.requesterUserId || null,
      requester_name: t.requesterName, requester_role: t.requesterRole, booking_id: t.bookingId || null,
      category: t.category || 'General', priority: t.priority || 'normal',
      subject: t.subject, description: t.description, status: t.status || 'open',
      assigned_to_role: t.assignedToRole || 'customer_support', resolution_note: t.resolutionNote || null,
      resolved_by: t.resolvedBy || null, created_at: t.createdAt || new Date().toISOString(),
      updated_at: t.updatedAt || new Date().toISOString(),
    }))),
    safeOptionalUpsert(sb, 'payment_refunds', (state.refunds || []).map(r => ({
      id: r.id, organization_id: r.organizationId || 'ORG-001', payment_id: r.paymentId,
      trip_id: r.tripId || null, driver_name: r.driverName || null, amount_php: r.amountPhp,
      reason: r.reason, refunded_by: r.refundedBy, created_at: r.createdAt || new Date().toISOString(),
    }))),
    safeOptionalUpsert(sb, 'charging_expenses', (state.chargingExpenses || []).map(e => ({
      id: e.id, organization_id: e.organizationId || 'ORG-001', vehicle_id: e.vehicleId,
      station_name: e.stationName, energy_kwh: Number(e.energyKwh || 0), amount_php: e.amountPhp,
      reference_no: e.referenceNo || null, notes: e.notes || null, recorded_by: e.recordedBy,
      created_at: e.createdAt || new Date().toISOString(),
    }))),
    state.driverComplianceAvailable !== false && safeOptionalUpsert(sb, 'driver_compliance', (state.drivers || []).map(d => ({
      driver_id: d.id,
      organization_id: d.organizationId || 'ORG-001',
      accreditation_no: d.accreditationNo || null,
      license_expiry: d.licenseExpiry || null,
      accreditation_expiry: d.accreditationExpiry || null,
      suspended: Boolean(d.suspended || d.status === 'suspended'),
      suspension_reason: d.suspensionReason || null,
      updated_at: new Date().toISOString(),
    })), { onConflict: 'driver_id' }),
    safeOptionalUpsert(sb, 'vehicle_compliance', (state.fleet || []).map(v => ({
      vehicle_id: v.id,
      organization_id: v.organizationId || 'ORG-001',
      odometer_km: Math.max(0, Math.round(Number(v.odometerKm || 0))),
      insurance_expiry: v.insuranceExpiry || null,
      registration_expiry: v.registrationExpiry || null,
      last_inspection_at: v.lastInspectionAt || null,
      repair_history_json: v.repairHistory || [],
      updated_at: new Date().toISOString(),
    })), { onConflict: 'vehicle_id' }),
    safeOptionalUpsert(sb, 'platform_licenses', state.licensing ? {
      organization_id: state.licensing.organizationId || 'ORG-001',
      plan_name: state.licensing.planName || 'Enterprise Mobility OS',
      status: state.licensing.status || 'Active',
      licensed_units: Math.max(1, Math.round(Number(state.licensing.licensedUnits || 10))),
      billing_cycle: state.licensing.billingCycle || 'Annual',
      license_key: state.licensing.licenseKey || 'BKM-ENT-2026-001',
      expires_at: state.licensing.expiresAt || null,
      updated_by: state.licensing.updatedBy || 'System Technical Admin',
      updated_at: new Date().toISOString(),
    } : null, { onConflict: 'organization_id' }),
    safeOptionalUpsert(sb, 'passenger_saved_places', (state.savedPlaces || []).map(p => ({
      id: p.id, user_id: p.user_id ?? p.userId, label: p.label, address: p.address,
    }))),
    safeOptionalUpsert(
      sb,
      'booking_payment_cards',
      (state.bookings || [])
        .filter(b => (b.payment === 'Debit Card' || b.payment === 'Credit Card' || b.payment === 'GCash') && b.cardLast4 && (b.cardBrand || b.payment === 'GCash'))
        .map(b => ({
          booking_id: b.id,
          organization_id: b.organizationId || 'ORG-001',
          payment_method: b.payment,
          card_brand: b.payment === 'GCash' ? 'GCash' : b.cardBrand,
          card_last4: b.cardLast4 || null,
        })),
      { onConflict: 'booking_id' },
    ),
    safeOptionalUpsert(sb, 'passenger_saved_cards', (state.savedCards || []).map(c => ({
      id: c.id,
      user_id: c.userId,
      card_type: c.cardType,
      card_brand: c.cardType === 'GCash' ? 'GCash' : c.cardBrand,
      card_last4: c.cardLast4 || null,
      label: c.label,
      is_default: Boolean(c.isDefault),
    }))),
  ]);
}
