-- BUKTRAMCO EV Taxi - Clean Seed Data (2 records per module)

insert into public.organizations (id, name, region, pilot_status, scope_label, unit_count, member_count) values
  ('ORG-001', 'BUKTRAMCO EV Taxi', 'Valencia & Malaybalay', 'Pilot active', 'Client portal available', 2, 12),
  ('DEMO-002', 'Sample Cooperative North', 'Demo region', 'Setup sample', 'Preview data', 2, 10)
on conflict (id) do nothing;

insert into public.service_areas (id, organization_id, name, municipality, authority_status, authority_note, base_fare_php, per_km_php, min_fare_php, center_lat, center_lng, ltfrb_confirmed) values
  ('AREA-VAL', 'ORG-001', 'Valencia City', 'Valencia City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 7.906400, 125.094200, false),
  ('AREA-MAL', 'ORG-001', 'Malaybalay City', 'Malaybalay City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 8.157500, 125.127800, false)
on conflict (id) do nothing;

insert into public.charging_stations (id, organization_id, name, municipality, charger_type, power_kw, total_bays, available_bays, status, map_x, map_y) values
  ('CHG-01', 'ORG-001', 'Valencia Charging Hub', 'Valencia City', 'DC Fast CCS2', 60, 4, 3, 'operational', 70, 56),
  ('CHG-02', 'ORG-001', 'Malaybalay Depot Fast Charger', 'Malaybalay City', 'DC Fast CCS2', 60, 2, 2, 'operational', 38, 26)
on conflict (id) do nothing;

insert into public.drivers (id, organization_id, full_name, license_no, phone_masked, assigned_vehicle_id, is_online, status, avatar_color, badge_label, trips_today, earnings_today_php, rating) values
  ('DRV-01', 'ORG-001', 'Marco Reyes', 'K02-18-041922', '+63 917 *** 1041', 'EV-01', true, 'available', '#184a3a', 'EXCELLENT DRIVER', 1, 95, 4.95),
  ('DRV-02', 'ORG-001', 'Jessa Lim', 'K02-19-052811', '+63 917 *** 2088', 'EV-02', true, 'available', '#1f6a52', 'VERIFIED DRIVER', 1, 85, 4.92)
on conflict (id) do nothing;

insert into public.vehicles (id, organization_id, plate_no, model, driver_id, driver_name, status, battery_pct, estimated_range_km, location_label, zone, map_x, map_y, ltfrb_case_no, franchise_status, meter_calibrated_at, active_trip_id) values
  ('EV-01', 'ORG-001', 'BKM 1001', 'BYD E6', 'DRV-01', 'Marco Reyes', 'available', 84, 215, 'Valencia City Plaza', 'Valencia', 62, 48, 'RX-2026-0101', 'Pending Region X validation', '2026-09-15', null),
  ('EV-02', 'ORG-001', 'BKM 1002', 'Nissan Leaf', 'DRV-02', 'Jessa Lim', 'available', 78, 190, 'Malaybalay Terminal', 'Malaybalay', 44, 28, 'RX-2026-0102', 'Pending Region X validation', '2026-09-15', null)
on conflict (id) do nothing;

insert into public.range_guard_policies (organization_id, pickup_estimate_km, charging_access_km, safety_reserve_km, low_battery_threshold_pct, updated_by) values
  ('ORG-001', 2, 10, 10, 25, 'System seed')
on conflict (organization_id) do nothing;

insert into public.governance_settings (organization_id, phase1_cash_enabled, phase1_qrph_enabled, phase2_provider, phase2_approved, ltfrb_region_x_confirmed, manual_dispatch_fallback, ra10173_dpo_contact) values
  ('ORG-001', true, true, 'none', false, false, false, 'dpo@buktramco.example.ph')
on conflict (organization_id) do nothing;

-- Portal Accounts (password for all demo accounts: buktramco2026)
insert into public.app_users (id, organization_id, full_name, email, phone_masked, role, driver_id, password_hash, ra10173_consent_at) values
  ('USR-SA', 'ORG-001', 'System Technical Admin', 'techadmin@buktramco.ph', '+63 917 *** 0001', 'super_admin', null, 'demo:buktramco2026', now()),
  ('USR-MGT', 'ORG-001', 'Elena Bautista', 'management@buktramco.ph', '+63 917 *** 0101', 'management', null, 'demo:buktramco2026', now()),
  ('USR-DSP', 'ORG-001', 'Carlo Vega', 'dispatch@buktramco.ph', '+63 917 *** 0201', 'dispatch', null, 'demo:buktramco2026', now()),
  ('USR-FIN', 'ORG-001', 'Marites Lim', 'finance@buktramco.ph', '+63 917 *** 0301', 'finance', null, 'demo:buktramco2026', now()),
  ('USR-DRV-01', 'ORG-001', 'Marco Reyes', 'marco.reyes@buktramco.ph', '+63 917 *** 1041', 'driver', 'DRV-01', 'demo:buktramco2026', now()),
  ('USR-DRV-02', 'ORG-001', 'Jessa Lim', 'jessa.lim@buktramco.ph', '+63 917 *** 2088', 'driver', 'DRV-02', 'demo:buktramco2026', now()),
  ('USR-PAX-01', 'ORG-001', 'Alex Santos', 'alex.santos@passenger.ph', '+63 917 *** 9001', 'passenger', null, 'demo:buktramco2026', now())
on conflict (id) do nothing;

-- Seed Bookings (2 clean entries)
insert into public.bookings (id, organization_id, passenger_user_id, passenger_name, passenger_phone_masked, channel, pickup_label, dropoff_label, service_area_id, distance_km, estimated_fare_php, meter_fare_php, authorized_discount_php, final_fare_php, payment_method, status, stage, assigned_vehicle_id, assigned_driver_id, assigned_driver_name, suggested_unit_id, selected_driver_id, driver_response, assignment_mode, note, range_required_km, eta_min, requested_at, matched_at, accepted_at, picked_up_at, trip_started_at, completed_at) values
  ('BK-2043', 'ORG-001', 'USR-PAX-01', 'Alex Santos', '+63 917 *** 9001', 'app', 'Valencia City Plaza', 'Malaybalay Public Market', 'AREA-VAL', 24, 180, null, 0, null, 'Cash', 'pending', 'pending', 'EV-01', 'DRV-01', 'Marco Reyes', 'EV-01', 'DRV-01', 'pending', 'passenger_selected', 'Awaiting Marco Reyes acceptance', 46, 6, now() - interval '3 minutes', null, null, null, null, null),
  ('BK-2040', 'ORG-001', 'USR-PAX-01', 'Grace T.', '+63 917 *** 9077', 'app', 'Valencia Public Market', 'San Carlos', 'AREA-VAL', 9, 95, 95, 0, 95, 'QR Ph', 'completed', 'completed', 'EV-01', 'DRV-01', 'Marco Reyes', 'EV-01', 'DRV-01', 'accepted', 'passenger_selected', null, 31, 0, now() - interval '70 minutes', now() - interval '69 minutes 35 seconds', now() - interval '69 minutes 15 seconds', now() - interval '63 minutes', now() - interval '62 minutes', now() - interval '45 minutes')
on conflict (id) do nothing;

insert into public.trip_feedback (id, organization_id, booking_id, passenger_user_id, rating, comment) values
  ('FB-2040', 'ORG-001', 'BK-2040', 'USR-PAX-01', 5, 'Quiet ride and polite driver.')
on conflict (booking_id) do nothing;

-- Seed Payments Ledger (linked cleanly to completed booking)
insert into public.payments (id, organization_id, booking_id, driver_id, driver_name, meter_fare_php, authorized_discount_php, amount_php, method, payment_phase, receipt_reference, driver_receipt_verified, status, verified_by, verified_at) values
  ('TX-901', 'ORG-001', 'BK-2040', 'DRV-01', 'Marco Reyes', 95, 0, 95, 'QR Ph (verified)', 'phase1_manual', 'QRPH-20261214-901', true, 'reconciled', 'Marites Lim', now() - interval '40 minutes')
on conflict (id) do nothing;

-- Seed Remittances (2 entries)
insert into public.remittances (id, organization_id, driver_id, driver_name, cash_collected_php, qr_collected_php, remitted_amount_php, reference_no, notes, status, verified_by, verified_at) values
  ('REM-101', 'ORG-001', 'DRV-01', 'Marco Reyes', 380, 95, 380, 'COOP-DEP-410', 'Morning shift cash remittance', 'verified', 'Marites Lim', now() - interval '55 minutes'),
  ('REM-102', 'ORG-001', 'DRV-02', 'Jessa Lim', 260, 0, 260, 'COOP-DEP-411', 'Midday cash turnover', 'submitted', null, null)
on conflict (id) do nothing;

insert into public.notifications (id, organization_id, type, target_role, message) values
  ('NTF-1', 'ORG-001', 'info', 'all', 'EV-01 and EV-02 active on Valencia - Malaybalay corridor.'),
  ('NTF-2', 'ORG-001', 'success', 'all', 'BK-2040 completed and reconciled (QR Ph).')
on conflict (id) do nothing;

insert into public.discount_policies (id, organization_id, name, discount_pct, requires_id_check, is_active) values
  ('DISC-SC', 'ORG-001', 'Senior Citizen (RA 9994)', 20, true, true),
  ('DISC-PWD', 'ORG-001', 'Persons with Disability (RA 10754)', 20, true, true)
on conflict (id) do nothing;

insert into public.audit_logs (id, organization_id, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json) values
  ('AUD-001', 'ORG-001', 'USR-FIN', 'Marites Lim', 'finance', 'payment.reconcile', 'payment', 'TX-901', '{"bookingId":"BK-2040","method":"QR Ph","amount":95}'::jsonb),
  ('AUD-002', 'ORG-001', 'USR-PAX-01', 'Alex Santos', 'passenger', 'booking.create', 'booking', 'BK-2043', '{"driverId":"DRV-01","unit":"EV-01"}'::jsonb)
on conflict (id) do nothing;
