import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const organizations = pgTable('organizations', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appUsers = pgTable(
  'app_users',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phoneMasked: text('phone_masked'),
    role: text('role').notNull(),
    driverId: text('driver_id'),
    passwordHash: text('password_hash').notNull(),
    ra10173ConsentAt: timestamp('ra10173_consent_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_app_users_org_role').on(t.organizationId, t.role)],
);

export const drivers = pgTable(
  'drivers',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    name: text('name').notNull(),
    licenseNo: text('license_no').notNull(),
    phoneMasked: text('phone_masked'),
    status: text('status').notNull().default('available'),
    rating: doublePrecision('rating').notNull().default(5.0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_drivers_org_status').on(t.organizationId, t.status)],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    plateNo: text('plate_no').notNull().unique(),
    model: text('model').notNull(),
    assignedDriverId: text('assigned_driver_id').references(() => drivers.id),
    batteryPct: integer('battery_pct').notNull().default(100),
    rangeKm: integer('range_km').notNull().default(300),
    status: text('status').notNull().default('available'),
    currentLat: doublePrecision('current_lat'),
    currentLng: doublePrecision('current_lng'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_vehicles_org_status').on(t.organizationId, t.status)],
);

export const bookings = pgTable(
  'bookings',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    passengerUserId: text('passenger_user_id').references(() => appUsers.id),
    passengerName: text('passenger_name').notNull(),
    pickup: text('pickup').notNull(),
    dropoff: text('dropoff').notNull(),
    distanceKm: doublePrecision('distance_km').notNull().default(5),
    estimatedFarePhp: integer('estimated_fare_php').notNull(),
    paymentMethod: text('payment_method').notNull().default('Cash'),
    status: text('status').notNull().default('pending'),
    assignedVehicleId: text('assigned_vehicle_id').references(() => vehicles.id),
    assignedDriverId: text('assigned_driver_id').references(() => drivers.id),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  t => [
    index('idx_bookings_org_status_requested').on(t.organizationId, t.status, t.requestedAt),
    index('idx_bookings_passenger_requested').on(t.passengerUserId, t.requestedAt),
    index('idx_bookings_driver_status').on(t.assignedDriverId, t.status),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    bookingId: text('booking_id')
      .notNull()
      .references(() => bookings.id),
    driverId: text('driver_id').references(() => drivers.id),
    amountPhp: integer('amount_php').notNull(),
    method: text('method').notNull(),
    paymentPhase: text('payment_phase').notNull().default('phase1_manual'),
    gatewayProvider: text('gateway_provider'),
    gatewayEventId: text('gateway_event_id'),
    receiptReference: text('receipt_reference'),
    status: text('status').notNull().default('pending'),
    verifiedBy: text('verified_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [
    index('idx_payments_org_status_created').on(t.organizationId, t.status, t.createdAt),
    uniqueIndex('idx_payments_gateway_event_id_unique').on(t.gatewayEventId),
  ],
);

export const remittances = pgTable(
  'remittances',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    driverId: text('driver_id')
      .notNull()
      .references(() => drivers.id),
    driverName: text('driver_name').notNull(),
    expectedCashPhp: integer('expected_cash_php').notNull(),
    submittedCashPhp: integer('submitted_cash_php').notNull(),
    variancePhp: integer('variance_php').notNull().default(0),
    status: text('status').notNull().default('pending'),
    verifiedBy: text('verified_by'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_remittances_org_status').on(t.organizationId, t.status, t.createdAt)],
);

export const chargingStations = pgTable(
  'charging_stations',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    name: text('name').notNull(),
    location: text('location').notNull(),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    totalPorts: integer('total_ports').notNull().default(4),
    availablePorts: integer('available_ports').notNull().default(4),
    powerKw: integer('power_kw').notNull().default(60),
    status: text('status').notNull().default('online'),
  },
  t => [index('idx_charging_stations_org').on(t.organizationId)],
);

export const chargingSessions = pgTable(
  'charging_sessions',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    vehicleId: text('vehicle_id')
      .notNull()
      .references(() => vehicles.id),
    stationId: text('station_id')
      .notNull()
      .references(() => chargingStations.id),
    driverId: text('driver_id').references(() => drivers.id),
    startBatteryPct: integer('start_battery_pct').notNull(),
    endBatteryPct: integer('end_battery_pct'),
    energyKwh: doublePrecision('energy_kwh'),
    status: text('status').notNull().default('active'),
    notes: text('notes'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  t => [index('idx_charging_sessions_org_status').on(t.organizationId, t.status, t.startedAt)],
);

export const supportTickets = pgTable(
  'support_tickets',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    requesterUserId: text('requester_user_id'),
    requesterName: text('requester_name').notNull(),
    requesterRole: text('requester_role').notNull(),
    bookingId: text('booking_id'),
    category: text('category').notNull().default('General'),
    priority: text('priority').notNull().default('normal'),
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    status: text('status').notNull().default('open'),
    assignedToRole: text('assigned_to_role').notNull().default('customer_support'),
    resolutionNote: text('resolution_note'),
    resolvedBy: text('resolved_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_support_tickets_org_status').on(t.organizationId, t.status, t.priority)],
);

export const governanceSettings = pgTable('governance_settings', {
  organizationId: text('organization_id')
    .primaryKey()
    .references(() => organizations.id),
  phase2Approved: boolean('phase2_approved').notNull().default(false),
  ra10173RetentionDays: integer('ra10173_retention_days').notNull().default(365),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const gpsTelemetryLogs = pgTable(
  'gps_telemetry_logs',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    vehicleId: text('vehicle_id')
      .notNull()
      .references(() => vehicles.id),
    driverId: text('driver_id').references(() => drivers.id),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    speedKph: doublePrecision('speed_kph').notNull().default(0),
    batteryPct: integer('battery_pct'),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_gps_org_vehicle_recorded').on(t.organizationId, t.vehicleId, t.recordedAt)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id),
    actorUserId: text('actor_user_id'),
    actorName: text('actor_name').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    detailsJson: jsonb('details_json').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('idx_audit_logs_org_created').on(t.organizationId, t.createdAt)],
);
