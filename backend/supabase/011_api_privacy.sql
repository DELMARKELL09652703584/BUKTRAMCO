-- Passenger and driver clients use the authenticated Node API. Only that API
-- may read raw account, trip, finance, location and support records.
begin;

alter table public.support_tickets enable row level security;

revoke all privileges on table
  public.app_users, public.drivers, public.driver_compliance, public.vehicles,
  public.gps_telemetry_logs, public.driver_availability, public.driver_assignments,
  public.bookings, public.booking_schedules, public.booking_responses,
  public.booking_status_history, public.booking_payment_cards, public.trip_feedback,
  public.payments, public.payment_refunds, public.remittances, public.passenger_saved_cards,
  public.passenger_saved_places, public.notifications, public.support_tickets,
  public.charging_sessions, public.downtime_records, public.audit_logs
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.app_users, public.drivers, public.driver_compliance, public.vehicles,
  public.gps_telemetry_logs, public.driver_availability, public.driver_assignments,
  public.bookings, public.booking_schedules, public.booking_responses,
  public.booking_status_history, public.booking_payment_cards, public.trip_feedback,
  public.payments, public.payment_refunds, public.remittances, public.passenger_saved_cards,
  public.passenger_saved_places, public.notifications, public.support_tickets,
  public.charging_sessions, public.downtime_records, public.audit_logs
to service_role;

commit;
