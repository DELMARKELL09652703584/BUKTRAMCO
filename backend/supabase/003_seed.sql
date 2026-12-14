-- BUKTRAMCO EV Taxi - Seed Data (Valencia City & Malaybalay City Pilot)

insert into public.organizations (id, name, region, pilot_status, scope_label, unit_count, member_count) values
  ('ORG-001', 'BUKTRAMCO EV Taxi', 'Valencia & Malaybalay', 'Pilot active', 'Client portal available', 8, 42),
  ('DEMO-002', 'Sample Cooperative North', 'Demo region', 'Setup sample', 'Preview data', 3, 16),
  ('DEMO-003', 'Sample Cooperative Central', 'Demo region', 'Review sample', 'Preview data', 9, 29)
on conflict (id) do nothing;

insert into public.service_areas (id, organization_id, name, municipality, authority_status, authority_note, base_fare_php, per_km_php, min_fare_php, center_lat, center_lng, ltfrb_confirmed) values
  ('AREA-VAL', 'ORG-001', 'Valencia City', 'Valencia City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 7.906400, 125.094200, false),
  ('AREA-MAL', 'ORG-001', 'Malaybalay City', 'Malaybalay City', 'pilot_active', 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', 45, 14, 55, 8.157500, 125.127800, false),
  ('AREA-MAR', 'ORG-001', 'Maramag', 'Maramag', 'planned_authority_pending', 'Proposed Phase II expansion; subject to confirmed operating authority', 45, 14, 55, 7.763300, 125.004700, false),
  ('AREA-DON', 'ORG-001', 'Don Carlos', 'Don Carlos', 'planned_authority_pending', 'Proposed Phase II expansion; subject to confirmed operating authority', 45, 14, 55, 7.683600, 124.996400, false),
  ('AREA-QUE', 'ORG-001', 'Quezon', 'Quezon', 'planned_authority_pending', 'Proposed Phase II expansion; subject to confirmed operating authority', 45, 14, 55, 7.730600, 125.098900, false)
on conflict (id) do nothing;

insert into public.charging_stations (id, organization_id, name, municipality, charger_type, power_kw, total_bays, available_bays, status, map_x, map_y) values
  ('CHG-01', 'ORG-001', 'Valencia Charging Hub', 'Valencia City', 'DC Fast CCS2', 60, 4, 3, 'operational', 70, 56),
  ('CHG-02', 'ORG-001', 'Malaybalay Depot Fast Charger', 'Malaybalay City', 'DC Fast CCS2', 60, 2, 2, 'operational', 38, 26),
  ('CHG-03', 'ORG-001', 'Casisang AC Bay', 'Malaybalay City', 'AC Type 2', 22, 2, 2, 'operational', 34, 24),
  ('CHG-04', 'ORG-001', 'Maramag Standby Hub', 'Maramag', 'AC Type 2', 22, 2, 2, 'maintenance', 42, 74)
on conflict (id) do nothing;

insert into public.drivers (id, organization_id, full_name, license_no, phone_masked, assigned_vehicle_id, is_online, trips_today, earnings_today_php, rating) values
  ('DRV-01', 'ORG-001', 'Marco Reyes', 'K02-18-041922', '+63 917 *** 1041', 'EV-01', true, 6, 640, 4.95),
  ('DRV-02', 'ORG-001', 'Jessa Lim', 'K02-19-052811', '+63 917 *** 2088', 'EV-02', true, 5, 520, 4.92),
  ('DRV-03', 'ORG-001', 'Rodel Tan', 'K02-17-031109', '+63 917 *** 3319', 'EV-03', true, 4, 430, 4.88),
  ('DRV-04', 'ORG-001', 'Ana Cruz', 'K02-20-068240', '+63 917 *** 4490', 'EV-04', false, 3, 310, 4.94),
  ('DRV-05', 'ORG-001', 'Leo Dela Pena', 'K02-18-071904', '+63 917 *** 5512', 'EV-05', true, 5, 555, 4.90),
  ('DRV-06', 'ORG-001', 'Nina Gomez', 'K02-21-019283', '+63 917 *** 6621', 'EV-06', true, 4, 480, 4.96),
  ('DRV-07', 'ORG-001', 'Paul Santos', 'K02-16-028192', '+63 917 *** 7743', 'EV-07', false, 0, 0, 4.85),
  ('DRV-08', 'ORG-001', 'Mila Robles', 'K02-20-099124', '+63 917 *** 8854', 'EV-08', true, 2, 210, 4.91)
on conflict (id) do nothing;

insert into public.vehicles (id, organization_id, plate_no, model, driver_id, driver_name, status, battery_pct, estimated_range_km, location_label, zone, map_x, map_y, ltfrb_case_no, franchise_status, meter_calibrated_at, active_trip_id) values
  ('EV-01', 'ORG-001', 'BKM 1001', 'BYD E6', 'DRV-01', 'Marco Reyes', 'available', 82, 210, 'Valencia City Plaza', 'Valencia', 62, 48, 'RX-2026-0101', 'Pending Region X validation', '2026-09-15', null),
  ('EV-02', 'ORG-001', 'BKM 1002', 'Nissan Leaf', 'DRV-02', 'Jessa Lim', 'on-trip', 64, 150, 'Sayre Hwy / Poblacion', 'Valencia', 55, 42, 'RX-2026-0102', 'Pending Region X validation', '2026-09-15', 'BK-2041'),
  ('EV-03', 'ORG-001', 'BKM 1003', 'BYD Dolphin', 'DRV-03', 'Rodel Tan', 'available', 91, 260, 'Malaybalay Terminal', 'Malaybalay', 44, 28, 'RX-2026-0103', 'Pending Region X validation', '2026-09-18', null),
  ('EV-04', 'ORG-001', 'BKM 1004', 'BYD E6', 'DRV-04', 'Ana Cruz', 'charging', 18, 38, 'Valencia Charging Hub', 'Valencia', 70, 55, 'RX-2026-0104', 'Pending Region X validation', '2026-09-18', null),
  ('EV-05', 'ORG-001', 'BKM 1005', 'Nissan Leaf', 'DRV-05', 'Leo Dela Pena', 'on-trip', 57, 120, 'Malaybalay - Casisang', 'Malaybalay', 35, 22, 'RX-2026-0105', 'Pending Region X validation', '2026-09-20', 'BK-2042'),
  ('EV-06', 'ORG-001', 'BKM 1006', 'BYD Dolphin', 'DRV-06', 'Nina Gomez', 'available', 76, 195, 'Aglayan', 'Malaybalay', 52, 35, 'RX-2026-0106', 'Pending Region X validation', '2026-09-20', null),
  ('EV-07', 'ORG-001', 'BKM 1007', 'BYD E6', 'DRV-07', 'Paul Santos', 'offline', 45, 100, 'Maramag Depot', 'Maramag', 40, 70, 'RX-2026-0107', 'Pending Region X validation', '2026-09-22', null),
  ('EV-08', 'ORG-001', 'BKM 1008', 'Nissan Leaf', 'DRV-08', 'Mila Robles', 'low-battery', 22, 48, 'Valencia - Hagkol', 'Valencia', 78, 52, 'RX-2026-0108', 'Pending Region X validation', '2026-09-22', null)
on conflict (id) do nothing;

insert into public.range_guard_policies (organization_id, pickup_estimate_km, charging_access_km, safety_reserve_km, low_battery_threshold_pct, updated_by) values
  ('ORG-001', 2, 10, 10, 25, 'System seed')
on conflict (organization_id) do nothing;

insert into public.governance_settings (organization_id, phase1_cash_enabled, phase1_qrph_enabled, phase2_provider, phase2_approved, ltfrb_region_x_confirmed, manual_dispatch_fallback, ra10173_dpo_contact) values
  ('ORG-001', true, true, 'none', false, false, false, 'dpo@buktramco.example.ph')
on conflict (organization_id) do nothing;

-- Demo Accounts (password for all demo accounts: buktramco2026)
insert into public.app_users (id, organization_id, full_name, email, phone_masked, role, driver_id, password_hash, ra10173_consent_at) values
  ('USR-SA', 'ORG-001', 'System Technical Admin', 'techadmin@buktramco.ph', '+63 917 *** 0001', 'super_admin', null, 'demo:buktramco2026', now()),
  ('USR-MGT', 'ORG-001', 'Elena Bautista', 'management@buktramco.ph', '+63 917 *** 0101', 'management', null, 'demo:buktramco2026', now()),
  ('USR-DSP', 'ORG-001', 'Carlo Vega', 'dispatch@buktramco.ph', '+63 917 *** 0201', 'dispatch', null, 'demo:buktramco2026', now()),
  ('USR-FIN', 'ORG-001', 'Marites Lim', 'finance@buktramco.ph', '+63 917 *** 0301', 'finance', null, 'demo:buktramco2026', now()),
  ('USR-DRV-01', 'ORG-001', 'Marco Reyes', 'marco.reyes@buktramco.ph', '+63 917 *** 1041', 'driver', 'DRV-01', 'demo:buktramco2026', now()),
  ('USR-DRV-02', 'ORG-001', 'Jessa Lim', 'jessa.lim@buktramco.ph', '+63 917 *** 2088', 'driver', 'DRV-02', 'demo:buktramco2026', now()),
  ('USR-PAX-01', 'ORG-001', 'Alex Santos', 'alex.santos@passenger.ph', '+63 917 *** 9001', 'passenger', null, 'demo:buktramco2026', now())
on conflict (id) do nothing;

-- Seed Bookings & Trip Lifecycle Records
insert into public.bookings (id, organization_id, passenger_user_id, passenger_name, passenger_phone_masked, channel, pickup_label, dropoff_label, service_area_id, distance_km, estimated_fare_php, meter_fare_php, authorized_discount_php, final_fare_php, payment_method, status, stage, assigned_vehicle_id, assigned_driver_id, assigned_driver_name, suggested_unit_id, range_required_km, eta_min, requested_at, matched_at, accepted_at, picked_up_at, trip_started_at, completed_at) values
  ('BK-2043', 'ORG-001', 'USR-PAX-01', 'Alex Santos', '+63 917 *** 9001', 'app', 'Valencia City Plaza', 'Malaybalay Public Market', 'AREA-VAL', 24, 180, null, 0, null, 'Cash', 'pending', 'requested', null, null, null, 'EV-01', 46, 6, now() - interval '3 minutes', null, null, null, null, null),
  ('BK-2042', 'ORG-001', null, 'Maria D.', '+63 917 *** 9012', 'app', 'Malaybalay Terminal', 'Casisang', 'AREA-MAL', 6, 75, null, 0, null, 'QR Ph', 'in-transit', 'in-transit', 'EV-05', 'DRV-05', 'Leo Dela Pena', 'EV-05', 28, 0, now() - interval '22 minutes', now() - interval '21 minutes', now() - interval '20 minutes', now() - interval '15 minutes', now() - interval '14 minutes', null),
  ('BK-2041', 'ORG-001', null, 'Jun P.', '+63 917 *** 9045', 'street-hail', 'Poblacion Valencia', 'Lumbo', 'AREA-VAL', 4, 60, null, 0, null, 'Cash', 'in-transit', 'in-transit', 'EV-02', 'DRV-02', 'Jessa Lim', 'EV-02', 26, 0, now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '30 minutes', now() - interval '29 minutes', now() - interval '28 minutes', null),
  ('BK-2040', 'ORG-001', 'USR-PAX-01', 'Grace T.', '+63 917 *** 9077', 'app', 'Valencia Public Market', 'San Carlos', 'AREA-VAL', 9, 95, 95, 0, 95, 'QR Ph', 'completed', 'completed', 'EV-01', 'DRV-01', 'Marco Reyes', 'EV-01', 31, 0, now() - interval '70 minutes', now() - interval '69 minutes 35 seconds', now() - interval '69 minutes 15 seconds', now() - interval '63 minutes', now() - interval '62 minutes', now() - interval '45 minutes'),
  ('BK-2039', 'ORG-001', null, 'Ronald M.', '+63 917 *** 9088', 'hotline', 'Malaybalay Plaza', 'Sumpong', 'AREA-MAL', 3, 55, 55, 0, 55, 'Cash', 'completed', 'completed', 'EV-03', 'DRV-03', 'Rodel Tan', 'EV-03', 25, 0, now() - interval '95 minutes', now() - interval '94 minutes 30 seconds', now() - interval '94 minutes 05 seconds', now() - interval '88 minutes', now() - interval '87 minutes', now() - interval '75 minutes'),
  ('BK-2038', 'ORG-001', 'USR-PAX-01', 'Liza K.', '+63 917 *** 9099', 'app', 'Aglayan', 'Valencia City Plaza', 'AREA-MAL', 8, 85, 85, 0, 85, 'Cash', 'completed', 'completed', 'EV-06', 'DRV-06', 'Nina Gomez', 'EV-06', 30, 0, now() - interval '125 minutes', now() - interval '124 minutes 32 seconds', now() - interval '124 minutes 10 seconds', now() - interval '118 minutes', now() - interval '117 minutes', now() - interval '100 minutes')
on conflict (id) do nothing;

-- Seed Payments Ledger
insert into public.payments (id, organization_id, booking_id, driver_id, driver_name, meter_fare_php, authorized_discount_php, amount_php, method, payment_phase, receipt_reference, driver_receipt_verified, status, verified_by, verified_at) values
  ('TX-901', 'ORG-001', 'BK-2040', 'DRV-01', 'Marco Reyes', 95, 0, 95, 'QR Ph (verified)', 'phase1_manual', 'QRPH-20261214-901', true, 'reconciled', 'Marites Lim', now() - interval '40 minutes'),
  ('TX-900', 'ORG-001', 'BK-2039', 'DRV-03', 'Rodel Tan', 55, 0, 55, 'Cash', 'phase1_manual', 'CASH-2039', true, 'reconciled', 'Marites Lim', now() - interval '70 minutes'),
  ('TX-899', 'ORG-001', 'BK-2038', 'DRV-06', 'Nina Gomez', 85, 0, 85, 'Cash', 'phase1_manual', 'CASH-2038', true, 'reconciled', 'Marites Lim', now() - interval '95 minutes')
on conflict (id) do nothing;

-- Seed Remittances
insert into public.remittances (id, organization_id, driver_id, driver_name, cash_collected_php, qr_collected_php, remitted_amount_php, reference_no, notes, status, verified_by, verified_at) values
  ('REM-101', 'ORG-001', 'DRV-03', 'Rodel Tan', 380, 190, 380, 'COOP-DEP-410', 'Morning shift cash remittance', 'verified', 'Marites Lim', now() - interval '55 minutes'),
  ('REM-102', 'ORG-001', 'DRV-06', 'Nina Gomez', 480, 0, 480, 'COOP-DEP-411', 'Midday batch cash turnover', 'submitted', null, null)
on conflict (id) do nothing;

-- Seed Charging Sessions & Downtime Records
insert into public.charging_sessions (id, organization_id, vehicle_id, station_id, driver_id, start_battery_pct, end_battery_pct, energy_kwh, status, notes) values
  ('CS-01', 'ORG-001', 'EV-04', 'CHG-01', 'DRV-04', 14, null, null, 'charging', 'Mid-shift fast charge at Valencia Hub')
on conflict (id) do nothing;

insert into public.downtime_records (id, organization_id, vehicle_id, reason, notes) values
  ('DT-01', 'ORG-001', 'EV-04', 'charging', 'Active DC fast charging at Valencia Charging Hub'),
  ('DT-02', 'ORG-001', 'EV-08', 'low-battery', 'Battery at 22% (48 km) — restricted by Range Guard pending recharge')
on conflict (id) do nothing;

insert into public.notifications (id, organization_id, type, message) values
  ('NTF-1', 'ORG-001', 'alert', 'EV-08 battery at 22% (48 km) — restricted from long trips.'),
  ('NTF-2', 'ORG-001', 'info', 'EV-04 charging at Valencia Charging Hub (18%).'),
  ('NTF-3', 'ORG-001', 'success', 'BK-2040 completed and reconciled (QR Ph).')
on conflict (id) do nothing;

insert into public.audit_logs (id, organization_id, actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json) values
  ('AUD-001', 'ORG-001', 'USR-FIN', 'Marites Lim', 'finance', 'payment.reconcile', 'payment', 'TX-901', '{"bookingId":"BK-2040","method":"QR Ph","amount":95}'::jsonb),
  ('AUD-002', 'ORG-001', 'USR-DSP', 'Carlo Vega', 'dispatch', 'booking.assign', 'booking', 'BK-2042', '{"vehicleId":"EV-05","rangeRequiredKm":28}'::jsonb)
on conflict (id) do nothing;
