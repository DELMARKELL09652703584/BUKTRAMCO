-- BUKTRAMCO EV Taxi Platform - Migration 002
-- Aligns database schema with the 10-Role Access Control Architecture & Customer Support Module.
-- Run this once in your Supabase Dashboard -> SQL Editor.

-- 1. Expand app_users.role constraint to support all 10 official RBAC roles (+ legacy 'management' alias)
alter table if exists public.app_users
  drop constraint if exists app_users_role_check;

alter table if exists public.app_users
  add constraint app_users_role_check
  check (role in (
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
  ));

-- 2. Customer Support Tickets table (used by Passengers, Drivers, Customer Support Officers, Operations Managers & Dispatchers)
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

create index if not exists idx_support_tickets_org_status
  on public.support_tickets(organization_id, status, created_at desc);

-- 3. Seed Cooperative Admin, Executive Management, Fleet Officer, and Customer Support baseline accounts if absent
insert into public.app_users (id, organization_id, full_name, email, phone_masked, role, password_hash, ra10173_consent_at, is_active)
values
  ('USR-CA', 'ORG-001', 'Ramon Villanueva', 'coopadmin@buktramco.ph', '+63 917 *** 0002', 'cooperative_admin', 'demo:buktramco2026', now(), true),
  ('USR-EX', 'ORG-001', 'Board Chairperson', 'board@buktramco.ph', '+63 917 *** 0003', 'executive_management', 'demo:buktramco2026', now(), true),
  ('USR-FM', 'ORG-001', 'Lester Dizon', 'fleet@buktramco.ph', '+63 917 *** 0401', 'fleet_officer', 'demo:buktramco2026', now(), true),
  ('USR-CS', 'ORG-001', 'Clarisse Navarro', 'support@buktramco.ph', '+63 917 *** 0501', 'customer_support', 'demo:buktramco2026', now(), true)
on conflict (email) do nothing;
