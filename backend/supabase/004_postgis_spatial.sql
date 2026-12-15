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

insert into public.discount_policies (id, organization_id, name, discount_pct, requires_id_check, is_active) values
  ('DISC-SC', 'ORG-001', 'Senior Citizen (RA 9994)', 20, true, true),
  ('DISC-PWD', 'ORG-001', 'Persons with Disability (RA 10754)', 20, true, true),
  ('DISC-STU', 'ORG-001', 'Student Fare Discount', 20, true, true)
on conflict (id) do nothing;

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
