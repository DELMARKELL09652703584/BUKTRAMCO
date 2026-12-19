-- BUKTRAMCO EV Taxi - Complete Supabase Setup Script (Run once in Supabase SQL Editor)

-- === SOURCE: backend/supabase/001_schema.sql ===
-- BUKTRAMCO EV Taxi Platform - Supabase PostgreSQL Schema
-- Aligned with Technical Proposal Slides 1-14 (Booking, Dispatch, EV Range Guard, Hybrid Payments, Governance)

create extension if not exists "pgcrypto";

-- 1. Organizations (Multi-tenant cooperative isolation)
create table if not exists public.organizations (
  id text primary key,
  name text not null,
  region text not null,
  pilot_status text not null default 'Setup sample',
  scope_label text not null default 'Preview data',
  unit_count integer not null default 0,
  member_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Application Users & RBAC Profiles
-- Roles: super_admin (technical admin), management, dispatch, finance, driver, passenger
create table if not exists public.app_users (
  id text primary key,
  auth_uid uuid unique,
  organization_id text not null references public.organizations(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone_masked text,
  role text not null check (role in ('super_admin', 'management', 'dispatch', 'finance', 'driver', 'passenger')),
  driver_id text,
  password_hash text not null,
  ra10173_consent_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Service Areas & Tariff Rules (Slide 3: Valencia, Malaybalay pilot + Maramag, Don Carlos, Quezon proposed)
create table if not exists public.service_areas (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  name text not null,
  municipality text not null,
  authority_status text not null check (authority_status in ('pilot_active', 'planned_authority_pending')),
  authority_note text not null,
  base_fare_php integer not null default 45,
  per_km_php integer not null default 14,
  min_fare_php integer not null default 55,
  center_lat numeric(9,6) not null,
  center_lng numeric(9,6) not null,
  ltfrb_confirmed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 4. Charging Stations Directory (Slide 7: Charging coordination)
create table if not exists public.charging_stations (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  name text not null,
  municipality text not null,
  charger_type text not null,
  power_kw integer not null,
  total_bays integer not null default 2,
  available_bays integer not null default 2,
  status text not null default 'operational' check (status in ('operational', 'busy', 'maintenance')),
  map_x numeric(5,2) not null default 50,
  map_y numeric(5,2) not null default 50,
  updated_at timestamptz not null default now()
);

-- 5. Drivers
create table if not exists public.drivers (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  full_name text not null,
  license_no text not null,
  phone_masked text not null,
  assigned_vehicle_id text,
  is_online boolean not null default true,
  status text not null default 'available',
  avatar_color text not null default '#184a3a',
  badge_label text not null default 'Verified Driver',
  availability_note text not null default 'Available for city & highway trips',
  available_from time default '05:00',
  available_until time default '22:00',
  avatar_url text,
  shift_started_at timestamptz,
  trips_today integer not null default 0,
  earnings_today_php integer not null default 0,
  rating numeric(3,2) not null default 4.90,
  updated_at timestamptz not null default now()
);

-- 6. Fleet Vehicles (Slide 5, 7, 10)
create table if not exists public.vehicles (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  plate_no text not null unique,
  model text not null,
  driver_id text references public.drivers(id) on delete set null,
  driver_name text not null,
  status text not null check (status in ('available', 'assigned', 'on-trip', 'charging', 'low-battery', 'offline', 'maintenance')),
  battery_pct integer not null check (battery_pct between 0 and 100),
  estimated_range_km integer not null check (estimated_range_km >= 0),
  location_label text not null,
  zone text not null,
  map_x numeric(5,2) not null default 50,
  map_y numeric(5,2) not null default 50,
  ltfrb_case_no text not null,
  franchise_status text not null default 'Pending Region X validation',
  meter_calibrated_at date,
  active_trip_id text,
  updated_at timestamptz not null default now()
);

-- 7. EV Range Guard Policy (Slide 7)
create table if not exists public.range_guard_policies (
  organization_id text primary key references public.organizations(id) on delete cascade,
  pickup_estimate_km integer not null default 2,
  charging_access_km integer not null default 10,
  safety_reserve_km integer not null default 10,
  low_battery_threshold_pct integer not null default 25,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 8. Bookings & 6-Stage Trip Lifecycle (Slide 6)
create table if not exists public.bookings (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  passenger_user_id text,
  passenger_name text not null,
  passenger_phone_masked text,
  channel text not null check (channel in ('app', 'hotline', 'street-hail')),
  pickup_label text not null,
  dropoff_label text not null,
  service_area_id text references public.service_areas(id),
  distance_km integer not null default 5,
  estimated_fare_php integer not null default 60,
  meter_fare_php integer,
  authorized_discount_php integer not null default 0,
  discount_reason text,
  final_fare_php integer,
  payment_method text not null check (payment_method in ('Cash', 'QR Ph', 'Debit Card', 'Credit Card', 'GCash')),
  status text not null check (status in ('pending', 'accepted', 'declined', 'confirmed', 'cancelled', 'driver-en-route', 'arrived', 'in-progress', 'completed')),
  stage text not null check (stage in ('pending', 'requested', 'matched', 'accepted', 'declined', 'confirmed', 'pickup', 'in-transit', 'driver-en-route', 'arrived', 'in-progress', 'completed', 'cancelled')),
  assigned_vehicle_id text references public.vehicles(id) on delete set null,
  assigned_driver_id text references public.drivers(id) on delete set null,
  assigned_driver_name text,
  suggested_unit_id text,
  selected_driver_id text references public.drivers(id) on delete set null,
  scheduled_at timestamptz,
  is_scheduled boolean not null default false,
  driver_response text default 'pending' check (driver_response in ('pending', 'accepted', 'declined')),
  driver_responded_at timestamptz,
  assignment_mode text default 'passenger_selected' check (assignment_mode in ('passenger_selected', 'dispatch_manual', 'auto_match', 'street_hail')),
  range_required_km integer,
  eta_min integer,
  note text,
  client_sync_id text unique,
  offline_buffered boolean not null default false,
  requested_at timestamptz not null default now(),
  matched_at timestamptz,
  accepted_at timestamptz,
  picked_up_at timestamptz,
  trip_started_at timestamptz,
  completed_at timestamptz
);

-- 9. Hybrid Payments Ledger (Slide 8: Phase I Cash/QR Ph + Phase II Gateway Ready)
create table if not exists public.payments (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null unique references public.bookings(id) on delete cascade,
  driver_id text references public.drivers(id) on delete set null,
  driver_name text not null,
  meter_fare_php integer not null,
  authorized_discount_php integer not null default 0,
  amount_php integer not null,
  method text not null,
  payment_phase text not null default 'phase1_manual' check (payment_phase in ('phase1_manual', 'phase2_gateway')),
  receipt_reference text,
  driver_receipt_verified boolean not null default false,
  status text not null check (status in ('pending-verify', 'reconciled', 'disputed')),
  verified_by text,
  verified_at timestamptz,
  gateway_provider text,
  gateway_event_id text,
  created_at timestamptz not null default now()
);

-- 10. Driver Remittances (Slide 4 & Slide 5)
create table if not exists public.remittances (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  driver_name text not null,
  shift_date date not null default current_date,
  cash_collected_php integer not null default 0,
  qr_collected_php integer not null default 0,
  remitted_amount_php integer not null default 0,
  reference_no text,
  notes text,
  status text not null default 'submitted' check (status in ('submitted', 'verified', 'flagged')),
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 11. Charging Sessions (Slide 7)
create table if not exists public.charging_sessions (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  vehicle_id text not null references public.vehicles(id) on delete cascade,
  station_id text not null references public.charging_stations(id) on delete cascade,
  driver_id text references public.drivers(id) on delete set null,
  start_battery_pct integer not null,
  end_battery_pct integer,
  energy_kwh numeric(6,2),
  status text not null default 'charging' check (status in ('charging', 'completed')),
  notes text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- 12. Vehicle Downtime Records (Slide 7)
create table if not exists public.downtime_records (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  vehicle_id text not null references public.vehicles(id) on delete cascade,
  reason text not null check (reason in ('charging', 'low-battery', 'maintenance', 'inspection', 'connectivity')),
  notes text not null,
  started_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text
);

-- 13. Passenger Trip Feedback (Slide 4)
create table if not exists public.trip_feedback (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null unique references public.bookings(id) on delete cascade,
  passenger_user_id text,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- 14. Operational Notifications & Alerts (Slide 5)
create table if not exists public.notifications (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  type text not null check (type in ('alert', 'info', 'success')),
  target_role text not null default 'all',
  target_user_id text,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. Immutable Governance Audit Logs (Slide 9 & 10: RA 10173 & Accountability)
create table if not exists public.audit_logs (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  actor_user_id text,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 16. Governance & Phase II Payment Settings (Slide 8 & Slide 10)
create table if not exists public.governance_settings (
  organization_id text primary key references public.organizations(id) on delete cascade,
  phase1_cash_enabled boolean not null default true,
  phase1_qrph_enabled boolean not null default true,
  phase2_provider text not null default 'none' check (phase2_provider in ('none', 'paymongo', 'maya')),
  phase2_approved boolean not null default false,
  ltfrb_region_x_confirmed boolean not null default false,
  manual_dispatch_fallback boolean not null default false,
  ra10173_dpo_contact text not null default 'dpo@buktramco.example.ph',
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_org_status on public.bookings(organization_id, status);
create index if not exists idx_bookings_passenger_user on public.bookings(passenger_user_id);
create index if not exists idx_bookings_assigned_driver on public.bookings(assigned_driver_id);
create index if not exists idx_vehicles_org_status on public.vehicles(organization_id, status);
create index if not exists idx_payments_org_status on public.payments(organization_id, status);
create index if not exists idx_notifications_org_created on public.notifications(organization_id, created_at desc);
create index if not exists idx_audit_logs_org_created on public.audit_logs(organization_id, created_at desc);

-- === SOURCE: backend/supabase/002_rls_policies.sql ===
-- BUKTRAMCO EV Taxi - Row Level Security Policies (Slide 10: RA 10173 & Tenant Isolation)
-- Express API with SUPABASE_SERVICE_ROLE_KEY enforces JWT & RBAC in middleware;
-- enabling RLS on every public table secures direct PostgREST / anon key access.

alter table public.organizations enable row level security;
alter table public.app_users enable row level security;
alter table public.service_areas enable row level security;
alter table public.charging_stations enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.range_guard_policies enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.remittances enable row level security;
alter table public.charging_sessions enable row level security;
alter table public.downtime_records enable row level security;
alter table public.trip_feedback enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.governance_settings enable row level security;

-- Security invoker helpers with pinned search_path (Supabase Security Checklist compliant)
create or replace function public.current_app_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', 'anon');
$$;

create or replace function public.current_org_id()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'organization_id', '');
$$;

-- Public read-only access for active service areas only (no PII)
drop policy if exists "service_areas_public_read" on public.service_areas;
create policy "service_areas_public_read" on public.service_areas
  for select using (true);

-- Authenticated cooperative policies
drop policy if exists "charging_stations_org_read" on public.charging_stations;
create policy "charging_stations_org_read" on public.charging_stations
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "organizations_scope_read" on public.organizations;
create policy "organizations_scope_read" on public.organizations
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or id = public.current_org_id()
  );

drop policy if exists "app_users_self_or_admin_read" on public.app_users;
create policy "app_users_self_or_admin_read" on public.app_users
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or auth_uid = (select auth.uid())
    or (organization_id = public.current_org_id() and public.current_app_role() = 'management')
  );

drop policy if exists "drivers_org_read" on public.drivers;
create policy "drivers_org_read" on public.drivers
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "vehicles_org_read" on public.vehicles;
create policy "vehicles_org_read" on public.vehicles
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "range_guard_policies_org_read" on public.range_guard_policies;
create policy "range_guard_policies_org_read" on public.range_guard_policies
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "bookings_scope_read" on public.bookings;
create policy "bookings_scope_read" on public.bookings
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch', 'finance'))
    or (public.current_app_role() = 'passenger' and passenger_user_id = (select auth.uid())::text)
    or (public.current_app_role() = 'driver' and assigned_driver_id = ((select auth.jwt()) -> 'app_metadata' ->> 'driver_id'))
  );

drop policy if exists "payments_finance_read" on public.payments;
create policy "payments_finance_read" on public.payments
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'finance'))
  );

drop policy if exists "remittances_scope_read" on public.remittances;
create policy "remittances_scope_read" on public.remittances
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'finance'))
    or (public.current_app_role() = 'driver' and driver_id = ((select auth.jwt()) -> 'app_metadata' ->> 'driver_id'))
  );

drop policy if exists "charging_sessions_org_read" on public.charging_sessions;
create policy "charging_sessions_org_read" on public.charging_sessions
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch', 'driver'))
  );

drop policy if exists "downtime_records_org_read" on public.downtime_records;
create policy "downtime_records_org_read" on public.downtime_records
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch', 'driver'))
  );

drop policy if exists "trip_feedback_org_read" on public.trip_feedback;
create policy "trip_feedback_org_read" on public.trip_feedback
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch'))
    or passenger_user_id = (select auth.uid())::text
  );

drop policy if exists "notifications_org_read" on public.notifications;
create policy "notifications_org_read" on public.notifications
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (
      organization_id = public.current_org_id()
      and (target_role = 'all' or target_role = public.current_app_role() or target_user_id = (select auth.uid())::text)
    )
  );

drop policy if exists "audit_logs_admin_read" on public.audit_logs;
create policy "audit_logs_admin_read" on public.audit_logs
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() = 'management')
  );

drop policy if exists "governance_settings_admin_read" on public.governance_settings;
create policy "governance_settings_admin_read" on public.governance_settings
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

-- === SOURCE: backend/supabase/004_postgis_spatial.sql ===
-- BUKTRAMCO EV Taxi - PostGIS Spatial Layer, GPS Telemetry, and Discount Policies
-- Run after 001_schema.sql, 002_rls_policies.sql, and 003_seed.sql in Supabase SQL Editor.

create extension if not exists postgis with schema extensions;

-- Spatial geography columns for real distance & nearest-vehicle queries
alter table public.vehicles
  add column if not exists current_lat numeric(9,6) default 7.906400,
  add column if not exists current_lng numeric(9,6) default 125.094200,
  add column if not exists location_geom geography(Point, 4326);

alter table public.charging_stations
  add column if not exists geo_lat numeric(9,6) default 7.906400,
  add column if not exists geo_lng numeric(9,6) default 125.094200,
  add column if not exists station_geom geography(Point, 4326);

alter table public.bookings
  add column if not exists pickup_lat numeric(9,6),
  add column if not exists pickup_lng numeric(9,6),
  add column if not exists dropoff_lat numeric(9,6),
  add column if not exists dropoff_lng numeric(9,6),
  add column if not exists pickup_geom geography(Point, 4326),
  add column if not exists dropoff_geom geography(Point, 4326);

-- GPS telemetry history table (Driver Location Sharing)
create table if not exists public.gps_telemetry_logs (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  vehicle_id text not null references public.vehicles(id) on delete cascade,
  driver_id text references public.drivers(id) on delete set null,
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  speed_kph numeric(5,2) default 0,
  recorded_at timestamptz not null default now()
);

-- Authorized Discount Policies (Super Admin / Fare & Discount Management)
create table if not exists public.discount_policies (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  name text not null,
  discount_pct integer not null default 0 check (discount_pct between 0 and 100),
  requires_id_check boolean not null default true,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Nearest eligible EV query using PostGIS ST_Distance
create or replace function public.nearest_eligible_vehicles(
  org_id text,
  target_lat double precision,
  target_lng double precision,
  required_range integer
)
returns table (
  vehicle_id text,
  driver_name text,
  battery_pct integer,
  estimated_range_km integer,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    v.id as vehicle_id,
    v.driver_name,
    v.battery_pct,
    v.estimated_range_km,
    st_distance(
      coalesce(v.location_geom, st_setsrid(st_makepoint(v.current_lng, v.current_lat), 4326)::geography),
      st_setsrid(st_makepoint(target_lng, target_lat), 4326)::geography
    ) as distance_meters
  from public.vehicles v
  where v.organization_id = org_id
    and v.status = 'available'
    and v.estimated_range_km >= required_range
  order by distance_meters asc, v.estimated_range_km desc;
$$;

alter table public.gps_telemetry_logs enable row level security;
alter table public.discount_policies enable row level security;

drop policy if exists "gps_telemetry_logs_org_read" on public.gps_telemetry_logs;
create policy "gps_telemetry_logs_org_read" on public.gps_telemetry_logs
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch'))
  );

drop policy if exists "discount_policies_org_read" on public.discount_policies;
create policy "discount_policies_org_read" on public.discount_policies
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

-- === SOURCE: backend/supabase/005_driver_selection_scheduling.sql ===
-- BUKTRAMCO EV Taxi - Driver Selection, Ride Scheduling & Unified 9-Status Workflow
-- Adds: booking_schedules, driver_assignments, booking_responses, driver_availability, booking_status_history

-- 1. Enrich drivers with avatar/display metadata
alter table public.drivers
  add column if not exists avatar_url text,
  add column if not exists badge_label text default 'Verified Driver',
  add column if not exists availability_note text default 'Available for city & highway trips';

-- 2. Extend bookings with passenger-selected driver, schedule, driver response & unified 9 statuses
alter table public.bookings
  drop constraint if exists bookings_status_check;

alter table public.bookings
  add column if not exists selected_driver_id text references public.drivers(id) on delete set null,
  add column if not exists scheduled_at timestamptz,
  add column if not exists is_scheduled boolean not null default false,
  add column if not exists driver_response text default 'pending' check (driver_response in ('pending', 'accepted', 'declined')),
  add column if not exists driver_responded_at timestamptz,
  add column if not exists assignment_mode text default 'passenger_selected' check (assignment_mode in ('passenger_selected', 'dispatch_manual', 'auto_match', 'street_hail'));

alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'accepted', 'declined', 'confirmed', 'cancelled', 'driver-en-route', 'arrived', 'in-progress', 'completed'));

-- 3. booking_schedules: reserves driver & vehicle time slots to prevent overlapping bookings
create table if not exists public.booking_schedules (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null unique references public.bookings(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  vehicle_id text not null references public.vehicles(id) on delete cascade,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  schedule_status text not null default 'reserved' check (schedule_status in ('reserved', 'active', 'completed', 'released')),
  created_at timestamptz not null default now()
);

-- 4. driver_assignments: tracks passenger-selected or dispatch-assigned driver history
create table if not exists public.driver_assignments (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null references public.bookings(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  vehicle_id text references public.vehicles(id) on delete set null,
  assignment_mode text not null check (assignment_mode in ('passenger_selected', 'dispatch_manual', 'auto_match', 'street_hail')),
  assigned_by_user_id text,
  assigned_by_role text not null,
  created_at timestamptz not null default now()
);

-- 5. booking_responses: immutable record of driver Accept / Decline responses
create table if not exists public.booking_responses (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null references public.bookings(id) on delete cascade,
  driver_id text not null references public.drivers(id) on delete cascade,
  response text not null check (response in ('accepted', 'declined')),
  reason text,
  responded_at timestamptz not null default now()
);

-- 6. driver_availability: driver availability windows & online shift status
create table if not exists public.driver_availability (
  driver_id text primary key references public.drivers(id) on delete cascade,
  organization_id text not null references public.organizations(id) on delete cascade,
  is_online boolean not null default true,
  available_from time default '05:00',
  available_until time default '22:00',
  updated_at timestamptz not null default now()
);

-- 7. booking_status_history: complete audit trail of booking status transitions
create table if not exists public.booking_status_history (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  booking_id text not null references public.bookings(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by_user_id text,
  changed_by_role text not null,
  note text,
  changed_at timestamptz not null default now()
);

create index if not exists idx_booking_schedules_driver_window on public.booking_schedules(driver_id, scheduled_start, scheduled_end);
create index if not exists idx_booking_status_history_booking on public.booking_status_history(booking_id, changed_at desc);

alter table public.booking_schedules enable row level security;
alter table public.driver_assignments enable row level security;
alter table public.booking_responses enable row level security;
alter table public.driver_availability enable row level security;
alter table public.booking_status_history enable row level security;

drop policy if exists "booking_schedules_org_read" on public.booking_schedules;
create policy "booking_schedules_org_read" on public.booking_schedules
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "driver_assignments_org_read" on public.driver_assignments;
create policy "driver_assignments_org_read" on public.driver_assignments
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch'))
    or (public.current_app_role() = 'driver' and driver_id = ((select auth.jwt()) -> 'app_metadata' ->> 'driver_id'))
  );

drop policy if exists "booking_responses_org_read" on public.booking_responses;
create policy "booking_responses_org_read" on public.booking_responses
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch'))
    or (public.current_app_role() = 'driver' and driver_id = ((select auth.jwt()) -> 'app_metadata' ->> 'driver_id'))
  );

drop policy if exists "driver_availability_org_read" on public.driver_availability;
create policy "driver_availability_org_read" on public.driver_availability
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

drop policy if exists "booking_status_history_org_read" on public.booking_status_history;
create policy "booking_status_history_org_read" on public.booking_status_history
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch', 'driver', 'passenger'))
  );

-- === SOURCE: backend/supabase/003_seed.sql ===
-- BUKTRAMCO EV Taxi - Clean Seed Data (2 records per module)

insert into public.organizations (id, name, region, pilot_status, scope_label, unit_count, member_count) values
  ('ORG-001', 'BUKTRAMCO EV Taxi', 'Valencia & Malaybalay', 'Pilot active', 'Client portal available', 2, 12),
  ('DEMO-002', 'Sample Cooperative North', 'Demo region', 'Setup sample', 'Preview data', 2, 10)
on conflict (id) do nothing;

insert into public.service_areas (id, organization_id, name, municipality, authority_status, authority_note, base_fare_php, per_km_php, min_fare_php, center_lat, center_lng, ltfrb_confirmed) values
  ('AREA-VAL', 'ORG-001', 'Valencia City', 'Valencia City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 7.906400, 125.094200, false),
  ('AREA-MAL', 'ORG-001', 'Malaybalay City', 'Malaybalay City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 8.157500, 125.127800, false)
on conflict (id) do nothing;

insert into public.charging_stations (id, organization_id, name, municipality, charger_type, power_kw, total_bays, available_bays, status, map_x, map_y) values
  ('CHG-01', 'ORG-001', 'Valencia Charging Hub', 'Valencia City', 'DC Fast CCS2', 60, 4, 3, 'operational', 70, 56),
  ('CHG-02', 'ORG-001', 'Malaybalay Depot Fast Charger', 'Malaybalay City', 'DC Fast CCS2', 60, 2, 2, 'operational', 38, 26)
on conflict (id) do nothing;

insert into public.drivers (id, organization_id, full_name, license_no, phone_masked, assigned_vehicle_id, is_online, status, avatar_color, badge_label, trips_today, earnings_today_php, rating) values
  ('DRV-01', 'ORG-001', 'Marco Reyes', 'K02-18-041922', '+63 917 *** 1041', 'EV-01', true, 'available', '#184a3a', 'EXCELLENT DRIVER', 1, 95, 4.95),
  ('DRV-02', 'ORG-001', 'Jessa Lim', 'K02-19-052811', '+63 917 *** 2088', 'EV-02', true, 'available', '#1f6a52', 'VERIFIED DRIVER', 1, 85, 4.92)
on conflict (id) do nothing;

insert into public.vehicles (id, organization_id, plate_no, model, driver_id, driver_name, status, battery_pct, estimated_range_km, location_label, zone, map_x, map_y, ltfrb_case_no, franchise_status, meter_calibrated_at, active_trip_id) values
  ('EV-01', 'ORG-001', 'BKM 1001', 'BYD E6', 'DRV-01', 'Marco Reyes', 'available', 84, 215, 'Valencia City Plaza', 'Valencia', 62, 48, 'RX-2026-0101', 'Pending Region X validation', '2026-09-15', null),
  ('EV-02', 'ORG-001', 'BKM 1002', 'Nissan Leaf', 'DRV-02', 'Jessa Lim', 'available', 78, 190, 'Malaybalay Terminal', 'Malaybalay', 44, 28, 'RX-2026-0102', 'Pending Region X validation', '2026-09-15', null)
on conflict (id) do nothing;

insert into public.range_guard_policies (organization_id, pickup_estimate_km, charging_access_km, safety_reserve_km, low_battery_threshold_pct, updated_by) values
  ('ORG-001', 2, 10, 10, 25, 'System seed')
on conflict (organization_id) do nothing;

insert into public.governance_settings (organization_id, phase1_cash_enabled, phase1_qrph_enabled, phase2_provider, phase2_approved, ltfrb_region_x_confirmed, manual_dispatch_fallback, ra10173_dpo_contact) values
  ('ORG-001', true, true, 'none', false, false, false, 'dpo@buktramco.example.ph')
on conflict (organization_id) do nothing;

-- Portal Accounts (password for all demo accounts: buktramco2026)
insert into public.app_users (id, organization_id, full_name, email, phone_masked, role, driver_id, password_hash, ra10173_consent_at) values
  ('USR-SA', 'ORG-001', 'System Technical Admin', 'techadmin@buktramco.ph', '+63 917 *** 0001', 'super_admin', null, 'demo:buktramco2026', now()),
  ('USR-MGT', 'ORG-001', 'Elena Bautista', 'management@buktramco.ph', '+63 917 *** 0101', 'management', null, 'demo:buktramco2026', now()),
  ('USR-DSP', 'ORG-001', 'Carlo Vega', 'dispatch@buktramco.ph', '+63 917 *** 0201', 'dispatch', null, 'demo:buktramco2026', now()),
  ('USR-FIN', 'ORG-001', 'Marites Lim', 'finance@buktramco.ph', '+63 917 *** 0301', 'finance', null, 'demo:buktramco2026', now()),
  ('USR-DRV-01', 'ORG-001', 'Marco Reyes', 'marco.reyes@buktramco.ph', '+63 917 *** 1041', 'driver', 'DRV-01', 'demo:buktramco2026', now()),
  ('USR-DRV-02', 'ORG-001', 'Jessa Lim', 'jessa.lim@buktramco.ph', '+63 917 *** 2088', 'driver', 'DRV-02', 'demo:buktramco2026', now()),
  ('USR-PAX-01', 'ORG-001', 'Alex Santos', 'alex.santos@passenger.ph', '+63 917 *** 9001', 'passenger', null, 'demo:buktramco2026', now())
on conflict (id) do nothing;

-- Seed Bookings (2 clean entries)
insert into public.bookings (id, organization_id, passenger_user_id, passenger_name, passenger_phone_masked, channel, pickup_label, dropoff_label, service_area_id, distance_km, estimated_fare_php, meter_fare_php, authorized_discount_php, final_fare_php, payment_method, status, stage, assigned_vehicle_id, assigned_driver_id, assigned_driver_name, suggested_unit_id, selected_driver_id, driver_response, assignment_mode, note, range_required_km, eta_min, requested_at, matched_at, accepted_at, picked_up_at, trip_started_at, completed_at) values
  ('BK-2043', 'ORG-001', 'USR-PAX-01', 'Alex Santos', '+63 917 *** 9001', 'app', 'Valencia City Plaza', 'Malaybalay Public Market', 'AREA-VAL', 24, 180, null, 0, null, 'Cash', 'pending', 'pending', 'EV-01', 'DRV-01', 'Marco Reyes', 'EV-01', 'DRV-01', 'pending', 'passenger_selected', 'Awaiting Marco Reyes acceptance', 46, 6, now() - interval '3 minutes', null, null, null, null, null),
  ('BK-2040', 'ORG-001', 'USR-PAX-01', 'Grace T.', '+63 917 *** 9077', 'app', 'Valencia Public Market', 'San Carlos', 'AREA-VAL', 9, 95, 95, 0, 95, 'QR Ph', 'completed', 'completed', 'EV-01', 'DRV-01', 'Marco Reyes', 'EV-01', 'DRV-01', 'accepted', 'passenger_selected', null, 31, 0, now() - interval '70 minutes', now() - interval '69 minutes 35 seconds', now() - interval '69 minutes 15 seconds', now() - interval '63 minutes', now() - interval '62 minutes', now() - interval '45 minutes')
on conflict (id) do nothing;

insert into public.trip_feedback (id, organization_id, booking_id, passenger_user_id, rating, comment) values
  ('FB-2040', 'ORG-001', 'BK-2040', 'USR-PAX-01', 5, 'Quiet ride and polite driver.')
on conflict (booking_id) do nothing;

-- Seed Payments Ledger (linked cleanly to completed booking)
insert into public.payments (id, organization_id, booking_id, driver_id, driver_name, meter_fare_php, authorized_discount_php, amount_php, method, payment_phase, receipt_reference, driver_receipt_verified, status, verified_by, verified_at) values
  ('TX-901', 'ORG-001', 'BK-2040', 'DRV-01', 'Marco Reyes', 95, 0, 95, 'QR Ph (verified)', 'phase1_manual', 'QRPH-20261214-901', true, 'reconciled', 'Marites Lim', now() - interval '40 minutes')
on conflict (id) do nothing;

-- Seed Remittances (2 entries)
insert into public.remittances (id, organization_id, driver_id, driver_name, cash_collected_php, qr_collected_php, remitted_amount_php, reference_no, notes, status, verified_by, verified_at) values
  ('REM-101', 'ORG-001', 'DRV-01', 'Marco Reyes', 380, 95, 380, 'COOP-DEP-410', 'Morning shift cash remittance', 'verified', 'Marites Lim', now() - interval '55 minutes'),
  ('REM-102', 'ORG-001', 'DRV-02', 'Jessa Lim', 260, 0, 260, 'COOP-DEP-411', 'Midday cash turnover', 'submitted', null, null)
on conflict (id) do nothing;

insert into public.notifications (id, organization_id, type, target_role, message) values
  ('NTF-1', 'ORG-001', 'info', 'all', 'EV-01 and EV-02 active on Valencia - Malaybalay corridor.'),
  ('NTF-2', 'ORG-001', 'success', 'all', 'BK-2040 completed and reconciled (QR Ph).')
on conflict (id) do nothing;

insert into public.discount_policies (id, organization_id, name, discount_pct, requires_id_check, is_active) values
  ('DISC-SC', 'ORG-001', 'Senior Citizen (RA 9994)', 20, true, true),
  ('DISC-PWD', 'ORG-001', 'Persons with Disability (RA 10754)', 20, true, true)
on conflict (id) do nothing;

insert into public.audit_logs (id, organization_id, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json) values
  ('AUD-001', 'ORG-001', 'USR-FIN', 'Marites Lim', 'finance', 'payment.reconcile', 'payment', 'TX-901', '{"bookingId":"BK-2040","method":"QR Ph","amount":95}'::jsonb),
  ('AUD-002', 'ORG-001', 'USR-PAX-01', 'Alex Santos', 'passenger', 'booking.create', 'booking', 'BK-2043', '{"driverId":"DRV-01","unit":"EV-01"}'::jsonb)
on conflict (id) do nothing;

-- Card Payments Extension (Cash, QR Ph, Debit Card & Credit Card)
create table if not exists public.booking_payment_cards (
  booking_id text primary key references public.bookings(id) on delete cascade,
  organization_id text not null references public.organizations(id) on delete cascade,
  payment_method text not null check (payment_method in ('Debit Card', 'Credit Card', 'GCash')),
  card_brand text not null,
  card_last4 text,
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_payment_cards_org
  on public.booking_payment_cards(organization_id);

create table if not exists public.passenger_saved_cards (
  id text primary key,
  user_id text not null,
  card_type text not null check (card_type in ('Debit Card', 'Credit Card', 'GCash')),
  card_brand text not null,
  card_last4 text,
  label text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_passenger_saved_cards_user
  on public.passenger_saved_cards(user_id);

alter table public.booking_payment_cards enable row level security;
alter table public.passenger_saved_cards enable row level security;

drop policy if exists "booking_payment_cards_org_read" on public.booking_payment_cards;
create policy "booking_payment_cards_org_read" on public.booking_payment_cards
  for select to authenticated using (
    (select public.current_app_role()) = 'super_admin'
    or organization_id = (select public.current_org_id())
  );

drop policy if exists "passenger_saved_cards_self_read" on public.passenger_saved_cards;
create policy "passenger_saved_cards_self_read" on public.passenger_saved_cards
  for select to authenticated using (
    (select public.current_app_role()) in ('super_admin', 'cooperative_admin')
    or user_id = coalesce((select auth.jwt()) ->> 'sub', '')
  );
