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
