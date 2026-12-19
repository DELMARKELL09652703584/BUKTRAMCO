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
-- Roles: 10 official system roles (SA, CA, EX, OM, FO, DP, FM, CS, Driver, Passenger)
create table if not exists public.app_users (
  id text primary key,
  auth_uid uuid unique,
  organization_id text not null references public.organizations(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone_masked text,
  role text not null check (role in (
    'super_admin',
    'cooperative_admin',
    'executive_management',
    'operations_manager',
    'management',
    'finance',
    'dispatch',
    'fleet_officer',
    'customer_support',
    'driver',
    'passenger'
  )),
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

-- 17. Customer Support Tickets (Page 3 & Page 5 Access Matrix: CS, OM, DP, CA, Drivers, Passengers)
create table if not exists public.support_tickets (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  requester_user_id text,
  requester_name text not null,
  requester_role text not null,
  booking_id text,
  category text not null default 'General',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  subject text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'in-review', 'escalated', 'resolved', 'closed')),
  assigned_to_role text not null default 'customer_support',
  resolution_note text,
  resolved_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_org_status on public.support_tickets(organization_id, status, created_at desc);
