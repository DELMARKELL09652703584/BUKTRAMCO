-- BUKTRAMCO EV Taxi — Migration 006: Production Security, RLS Coverage, Idempotency & Performance Indexes
-- Aligns PostgreSQL / Supabase with ARCHITECTURE.md Phase 1 & Phase 2 readiness.

-- 1. High-Impact Composite Indexes for Targeted Domain Queries (replaces full-table SELECT *)
create index if not exists idx_bookings_org_status_requested
  on public.bookings (organization_id, status, requested_at desc);

create index if not exists idx_bookings_passenger_requested
  on public.bookings (passenger_user_id, requested_at desc);

create index if not exists idx_bookings_driver_status
  on public.bookings (assigned_driver_id, status);

create index if not exists idx_payments_org_status_created
  on public.payments (organization_id, status, created_at desc);

create index if not exists idx_remittances_org_status
  on public.remittances (organization_id, status, created_at desc);

create index if not exists idx_audit_logs_org_created
  on public.audit_logs (organization_id, created_at desc);

-- 2. Strict Webhook Idempotency Constraint (prevents duplicate settlement under concurrent webhooks)
alter table public.payments
  add column if not exists gateway_provider text,
  add column if not exists gateway_event_id text;

create unique index if not exists idx_payments_gateway_event_id_unique
  on public.payments (gateway_event_id)
  where gateway_event_id is not null;

-- 3. Enable Row-Level Security (RLS) on all operational & compliance tables
do $$
declare
  tbl text;
  tables text[] := array[
    'support_tickets',
    'payment_refunds',
    'charging_expenses',
    'vehicle_compliance',
    'platform_licenses',
    'passenger_saved_places',
    'booking_schedules',
    'driver_assignments',
    'booking_responses',
    'booking_status_history',
    'gps_telemetry_logs',
    'discount_policies'
  ];
begin
  foreach tbl in array tables loop
    if to_regclass(format('public.%I', tbl)) is not null then
      execute format('alter table public.%I enable row level security', tbl);
    end if;
  end loop;
end $$;

-- 4. Append-Only Audit Log Protection (RA 10173 & Financial Integrity)
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'audit_logs is strictly append-only (RA 10173 compliance). UPDATE and DELETE are prohibited.';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row
  execute function public.prevent_audit_log_mutation();
