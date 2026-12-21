-- BUKTRAMCO EV Taxi - Proposal Compliance Upgrade (009)
-- Adds timed_out offer lifecycle support, offer_expires_at, and driver_compliance (accreditation, document expiry, suspension).
-- Safe to run after 008_checkout.sql in Supabase SQL Editor.

begin;

alter table public.bookings
  drop constraint if exists bookings_status_check,
  drop constraint if exists bookings_stage_check,
  drop constraint if exists bookings_driver_response_check;

alter table public.bookings
  add column if not exists offer_expires_at timestamptz;

alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'accepted', 'declined', 'timed_out', 'confirmed', 'cancelled', 'driver-en-route', 'arrived', 'in-progress', 'completed'));

alter table public.bookings
  add constraint bookings_stage_check
  check (stage in ('pending', 'requested', 'matched', 'accepted', 'declined', 'timed_out', 'confirmed', 'pickup', 'in-transit', 'driver-en-route', 'arrived', 'in-progress', 'completed', 'cancelled'));

alter table public.bookings
  add constraint bookings_driver_response_check
  check (driver_response in ('pending', 'accepted', 'declined', 'timed_out'));

alter table public.booking_responses
  drop constraint if exists booking_responses_response_check;

alter table public.booking_responses
  add constraint booking_responses_response_check
  check (response in ('accepted', 'declined', 'timed_out'));

create table if not exists public.driver_compliance (
  driver_id text primary key references public.drivers(id) on delete cascade,
  organization_id text not null references public.organizations(id) on delete cascade,
  accreditation_no text,
  license_expiry date,
  accreditation_expiry date,
  suspended boolean not null default false,
  suspension_reason text,
  updated_at timestamptz not null default now()
);

alter table public.driver_compliance enable row level security;

drop policy if exists "driver_compliance_org_read" on public.driver_compliance;
create policy "driver_compliance_org_read" on public.driver_compliance
  for select to authenticated using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

commit;
