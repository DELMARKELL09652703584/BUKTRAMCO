-- BUKTRAMCO EV Taxi Platform - Migration 007
-- Native GCash payment method constraint expansion alongside Cash, Debit Card, Credit Card & QR Ph

alter table public.bookings
  drop constraint if exists bookings_payment_method_check;

alter table public.bookings
  add constraint bookings_payment_method_check
  check (payment_method in ('Cash', 'QR Ph', 'Debit Card', 'Credit Card', 'GCash'));

alter table public.booking_payment_cards
  drop constraint if exists booking_payment_cards_payment_method_check;

alter table public.booking_payment_cards
  add constraint booking_payment_cards_payment_method_check
  check (payment_method in ('Debit Card', 'Credit Card', 'GCash'));

alter table public.passenger_saved_cards
  drop constraint if exists passenger_saved_cards_card_type_check;

alter table public.passenger_saved_cards
  add constraint passenger_saved_cards_card_type_check
  check (card_type in ('Debit Card', 'Credit Card', 'GCash'));
