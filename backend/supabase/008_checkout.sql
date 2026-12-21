-- Apply after 007_gcash_payments.sql before upgrading the API.
begin;
alter table public.payments
  add column if not exists checkout_id text,
  add column if not exists checkout_url_enc text,
  add column if not exists integrity_sig text;
create unique index if not exists payments_checkout_unique on public.payments(checkout_id) where checkout_id is not null;
create unique index if not exists payments_one_per_trip on public.payments(booking_id);
create unique index if not exists payments_provider_receipt on public.payments(receipt_reference)
  where payment_phase = 'phase2_gateway' and status = 'reconciled';
create unique index if not exists remittances_unique_reference on public.remittances(organization_id, lower(reference_no));
alter table public.notifications add column if not exists read_by text[] not null default '{}';
commit;
