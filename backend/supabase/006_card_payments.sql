-- BUKTRAMCO EV Taxi Platform - Migration 006
-- Support Cash, QR Ph, and all major Card payments (Debit Card & Credit Card)
-- across Bookings, Booking Card Metadata, and Passenger Saved Cards.
-- Run this once in Supabase Dashboard -> SQL Editor.

-- 1. Update bookings payment_method CHECK constraint to allow Debit Card & Credit Card
alter table public.bookings
  drop constraint if exists bookings_payment_method_check;

alter table public.bookings
  add constraint bookings_payment_method_check
  check (payment_method in ('Cash', 'QR Ph', 'Debit Card', 'Credit Card'));

-- 2. Masked booking card metadata (stores network & last 4 digits only — never full PAN/CVV)
create table if not exists public.booking_payment_cards (
  booking_id text primary key references public.bookings(id) on delete cascade,
  organization_id text not null references public.organizations(id) on delete cascade,
  payment_method text not null check (payment_method in ('Debit Card', 'Credit Card')),
  card_brand text not null,
  card_last4 text,
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_payment_cards_org
  on public.booking_payment_cards(organization_id);

-- 3. Passenger saved masked card preferences
create table if not exists public.passenger_saved_cards (
  id text primary key,
  user_id text not null,
  card_type text not null check (card_type in ('Debit Card', 'Credit Card')),
  card_brand text not null,
  card_last4 text,
  label text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_passenger_saved_cards_user
  on public.passenger_saved_cards(user_id);

alter table public.booking_payment_cards enable row level security;
alter table public.passenger_saved_cards enable row level security;

drop policy if exists "booking_payment_cards_org_read" on public.booking_payment_cards;
create policy "booking_payment_cards_org_read" on public.booking_payment_cards
  for select to authenticated using (
    (select public.current_app_role()) = 'super_admin'
    or organization_id = (select public.current_org_id())
  );

drop policy if exists "passenger_saved_cards_self_read" on public.passenger_saved_cards;
create policy "passenger_saved_cards_self_read" on public.passenger_saved_cards
  for select to authenticated using (
    (select public.current_app_role()) in ('super_admin', 'cooperative_admin')
    or user_id = coalesce((select auth.jwt()) ->> 'sub', '')
  );
