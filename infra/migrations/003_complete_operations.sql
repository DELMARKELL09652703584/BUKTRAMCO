-- BUKTRAMCO EV Taxi Platform - Migration 003
-- Complete Operations Alignment: Refunds, Charging Expenses, Vehicle Compliance,
-- Passenger Saved Destinations, and Platform Licensing.
-- Run this once in your Supabase Dashboard -> SQL Editor.

-- 1. Authorized Payment Refunds (Finance Officer)
create table if not exists public.payment_refunds (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  payment_id text not null,
  trip_id text,
  driver_name text,
  amount_php integer not null check (amount_php > 0),
  reason text not null,
  refunded_by text not null,
  created_at timestamptz not null default now()
);

-- 2. EV Charging Utility Expenses (Finance Officer)
create table if not exists public.charging_expenses (
  id text primary key,
  organization_id text not null references public.organizations(id) on delete cascade,
  vehicle_id text not null,
  station_name text not null,
  energy_kwh numeric(8,2) not null default 0,
  amount_php integer not null check (amount_php >= 0),
  reference_no text,
  notes text,
  recorded_by text not null,
  created_at timestamptz not null default now()
);

-- 3. Vehicle Compliance & Maintenance Specs (Fleet Officer)
create table if not exists public.vehicle_compliance (
  vehicle_id text primary key references public.vehicles(id) on delete cascade,
  organization_id text not null references public.organizations(id) on delete cascade,
  odometer_km integer not null default 0,
  insurance_expiry date,
  registration_expiry date,
  last_inspection_at date,
  repair_history_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 4. Platform Licensing & Subscription Config (Super Admin)
create table if not exists public.platform_licenses (
  organization_id text primary key references public.organizations(id) on delete cascade,
  plan_name text not null default 'Enterprise Mobility OS',
  status text not null default 'Active',
  licensed_units integer not null default 10,
  billing_cycle text not null default 'Annual',
  license_key text not null default 'BKM-ENT-2026-001',
  expires_at date,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- 5. Passenger Saved Destinations (Mobile App)
create table if not exists public.passenger_saved_places (
  id text primary key,
  user_id text not null,
  label text not null,
  address text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on new tables (backend service_role bypasses RLS safely)
alter table public.payment_refunds enable row level security;
alter table public.charging_expenses enable row level security;
alter table public.vehicle_compliance enable row level security;
alter table public.platform_licenses enable row level security;
alter table public.passenger_saved_places enable row level security;
