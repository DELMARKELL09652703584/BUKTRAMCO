-- The API role commits the meter, ledger, shift and audit trail together.
begin;

create unique index if not exists payments_manual_reference
  on public.payments (organization_id, lower(receipt_reference))
  where payment_phase = 'phase1_manual' and receipt_reference is not null;

create or replace function public.commit_ride_payment(
  fare jsonb, ride jsonb, vehicle jsonb, transition jsonb, audit_entry jsonb, notice jsonb
) returns void
language plpgsql security invoker set search_path = pg_catalog, public
as $$
declare
  p public.payments%rowtype;
  b public.bookings%rowtype;
begin
  p := jsonb_populate_record(null::public.payments, fare);
  select * into strict b from public.bookings
    where id = p.booking_id and organization_id = p.organization_id
      and assigned_driver_id = p.driver_id for update;

  if p.amount_php <= 0 or p.amount_php <> p.meter_fare_php - p.authorized_discount_php
      or p.authorized_discount_php < 0 or p.meter_fare_php > 50000 or p.integrity_sig is null then
    raise exception 'Invalid meter settlement' using errcode = '23514';
  end if;

  if ride is not null then
    if b.status <> 'in-progress' or b.id <> ride->>'id'
        or b.assigned_vehicle_id is distinct from vehicle->>'id'
        or (p.payment_phase = 'phase2_gateway' and
            (p.status <> 'pending-verify' or p.driver_receipt_verified or p.receipt_reference is not null
             or b.payment_method <> ride->>'payment' or b.passenger_user_id is null))
        or (p.payment_phase = 'phase1_manual' and
            (not p.driver_receipt_verified or nullif(p.receipt_reference, '') is null
             or (p.status = 'reconciled') <> (ride->>'payment' = 'Cash'))) then
      raise exception 'Ride or payment has changed' using errcode = '23514';
    end if;

    update public.bookings set
      status = 'completed', stage = 'completed', completed_at = (ride->>'completedAtIso')::timestamptz,
      meter_fare_php = p.meter_fare_php, authorized_discount_php = p.authorized_discount_php,
      discount_reason = ride->>'discountReason', final_fare_php = p.amount_php,
      payment_method = ride->>'payment', offline_buffered = (ride->>'offlineBuffered')::boolean
    where id = b.id;

    p.created_at := (ride->>'completedAtIso')::timestamptz;
    insert into public.payments select p.*;

    update public.vehicles set active_trip_id = null, location_label = b.dropoff_label,
      status = vehicle->>'status', battery_pct = (vehicle->>'battery')::integer,
      estimated_range_km = (vehicle->>'rangeKm')::integer
    where id = b.assigned_vehicle_id and organization_id = b.organization_id
      and driver_id = p.driver_id and active_trip_id = b.id;
    if not found then
      raise exception 'Vehicle assignment changed' using errcode = '23514';
    end if;
    update public.drivers set trips_today = trips_today + 1, earnings_today_php = earnings_today_php + p.amount_php
      where id = p.driver_id and organization_id = b.organization_id;
    update public.booking_schedules set schedule_status = 'completed' where booking_id = b.id;
    insert into public.booking_status_history
      select * from jsonb_populate_record(null::public.booking_status_history, transition);

    delete from public.booking_payment_cards where booking_id = b.id;
    if ride->>'cardLast4' ~ '^[0-9]{4}$' and ride->>'payment' in ('GCash','Debit Card','Credit Card') then
      insert into public.booking_payment_cards (booking_id, organization_id, payment_method, card_brand, card_last4)
        values (b.id, b.organization_id, ride->>'payment', ride->>'cardBrand', ride->>'cardLast4');
    end if;
  else
    -- A delayed callback cannot overwrite a newer checkout or a reconciled fare.
    if b.status <> 'completed' or b.final_fare_php is distinct from p.amount_php or p.status <> 'reconciled'
        or nullif(p.receipt_reference, '') is null or p.verified_at is null then
      raise exception 'Invalid payment verification' using errcode = '23514';
    end if;
    update public.payments set status = p.status, method = p.method, verified_at = p.verified_at,
      verified_by = p.verified_by, receipt_reference = p.receipt_reference,
      integrity_sig = p.integrity_sig, checkout_url_enc = null
    where id = p.id and booking_id = b.id and organization_id = b.organization_id
      and amount_php = p.amount_php and status = 'pending-verify' and payment_phase = p.payment_phase
      and ((payment_phase = 'phase2_gateway' and checkout_id = p.checkout_id and p.verified_by = 'PayMongo')
        or (payment_phase = 'phase1_manual' and driver_receipt_verified
          and (receipt_reference is null or receipt_reference = p.receipt_reference)));
    if not found then
      raise exception 'Payment state changed' using errcode = '23514';
    end if;
  end if;

  insert into public.audit_logs select * from jsonb_populate_record(null::public.audit_logs, audit_entry);
  insert into public.notifications select * from jsonb_populate_record(null::public.notifications, notice);
end;
$$;

revoke all on function public.commit_ride_payment(jsonb,jsonb,jsonb,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.commit_ride_payment(jsonb,jsonb,jsonb,jsonb,jsonb,jsonb) to service_role;
commit;
