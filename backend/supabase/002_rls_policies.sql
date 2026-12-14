-- BUKTRAMCO EV Taxi - Row Level Security Policies (Slide 10: RA 10173 & Tenant Isolation)
-- When Node.js API uses SUPABASE_SERVICE_ROLE_KEY it verifies JWT & RBAC in middleware;
-- enabling RLS protects direct PostgREST / anon key access from browser clients.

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

-- Helper to extract organization_id & role from Supabase JWT app_metadata when direct client access is used
create or replace function public.current_app_role()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'anon');
$$;

create or replace function public.current_org_id()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'organization_id', '');
$$;

-- Public read-only access for active service areas & charging directory only (no personal PII)
create policy "service_areas_public_read" on public.service_areas
  for select using (true);

create policy "charging_stations_org_read" on public.charging_stations
  for select using (
    public.current_app_role() = 'super_admin'
    or organization_id = public.current_org_id()
  );

-- Organization scoped policies
create policy "organizations_scope_read" on public.organizations
  for select using (
    public.current_app_role() = 'super_admin'
    or id = public.current_org_id()
  );

create policy "bookings_scope_read" on public.bookings
  for select using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'dispatch', 'finance'))
    or (public.current_app_role() = 'passenger' and passenger_user_id = auth.uid()::text)
    or (public.current_app_role() = 'driver' and assigned_driver_id = (auth.jwt() -> 'app_metadata' ->> 'driver_id'))
  );

create policy "payments_finance_read" on public.payments
  for select using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() in ('management', 'finance'))
  );

create policy "audit_logs_admin_read" on public.audit_logs
  for select using (
    public.current_app_role() = 'super_admin'
    or (organization_id = public.current_org_id() and public.current_app_role() = 'management')
  );
