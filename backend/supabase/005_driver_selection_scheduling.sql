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
