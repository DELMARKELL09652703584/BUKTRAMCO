import crypto from 'node:crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('demo:')) {
    return String(password) === storedHash.slice('demo:'.length);
  }
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function createSeedState() {
  const now = Date.now();
  const min = m => new Date(now - m * 60000).toISOString();

  return {
    organizations: [
      { id: 'ORG-001', name: 'BUKTRAMCO EV Taxi', region: 'Valencia & Malaybalay', units: 8, members: 42, status: 'Pilot active', scope: 'Client portal available' },
      { id: 'DEMO-002', name: 'Sample Cooperative North', region: 'Demo region', units: 3, members: 16, status: 'Setup sample', scope: 'Preview data' },
      { id: 'DEMO-003', name: 'Sample Cooperative Central', region: 'Demo region', units: 9, members: 29, status: 'Review sample', scope: 'Preview data' },
    ],
    users: [
      { id: 'USR-SA', organizationId: 'ORG-001', fullName: 'System Technical Admin', email: 'techadmin@buktramco.ph', phoneMasked: '+63 917 *** 0001', role: 'super_admin', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-MGT', organizationId: 'ORG-001', fullName: 'Elena Bautista', email: 'management@buktramco.ph', phoneMasked: '+63 917 *** 0101', role: 'management', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DSP', organizationId: 'ORG-001', fullName: 'Carlo Vega', email: 'dispatch@buktramco.ph', phoneMasked: '+63 917 *** 0201', role: 'dispatch', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-FIN', organizationId: 'ORG-001', fullName: 'Marites Lim', email: 'finance@buktramco.ph', phoneMasked: '+63 917 *** 0301', role: 'finance', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DRV-01', organizationId: 'ORG-001', fullName: 'Marco Reyes', email: 'marco.reyes@buktramco.ph', phoneMasked: '+63 917 *** 1041', role: 'driver', driverId: 'DRV-01', passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DRV-02', organizationId: 'ORG-001', fullName: 'Jessa Lim', email: 'jessa.lim@buktramco.ph', phoneMasked: '+63 917 *** 2088', role: 'driver', driverId: 'DRV-02', passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DRV-03', organizationId: 'ORG-001', fullName: 'Rodel Tan', email: 'rodel.tan@buktramco.ph', phoneMasked: '+63 917 *** 3319', role: 'driver', driverId: 'DRV-03', passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-PAX-01', organizationId: 'ORG-001', fullName: 'Alex Santos', email: 'alex.santos@passenger.ph', phoneMasked: '+63 917 *** 9001', role: 'passenger', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
    ],
    serviceAreas: [
      { id: 'AREA-VAL', organizationId: 'ORG-001', name: 'Valencia City', municipality: 'Valencia City', authorityStatus: 'pilot_active', authorityNote: 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.9064, centerLng: 125.0942, ltfrbConfirmed: false },
      { id: 'AREA-MAL', organizationId: 'ORG-001', name: 'Malaybalay City', municipality: 'Malaybalay City', authorityStatus: 'pilot_active', authorityNote: 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 8.1575, centerLng: 125.1278, ltfrbConfirmed: false },
      { id: 'AREA-MAR', organizationId: 'ORG-001', name: 'Maramag', municipality: 'Maramag', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed Phase II expansion; subject to confirmed operating authority', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.7633, centerLng: 125.0047, ltfrbConfirmed: false },
      { id: 'AREA-DON', organizationId: 'ORG-001', name: 'Don Carlos', municipality: 'Don Carlos', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed Phase II expansion; subject to confirmed operating authority', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.6836, centerLng: 124.9964, ltfrbConfirmed: false },
      { id: 'AREA-QUE', organizationId: 'ORG-001', name: 'Quezon', municipality: 'Quezon', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed Phase II expansion; subject to confirmed operating authority', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.7306, centerLng: 125.0989, ltfrbConfirmed: false },
    ],
    chargingStations: [
      { id: 'CHG-01', organizationId: 'ORG-001', name: 'Valencia Charging Hub', municipality: 'Valencia City', chargerType: 'DC Fast CCS2', powerKw: 60, totalBays: 4, availableBays: 3, status: 'operational', lng: 70, lat: 56 },
      { id: 'CHG-02', organizationId: 'ORG-001', name: 'Malaybalay Depot Fast Charger', municipality: 'Malaybalay City', chargerType: 'DC Fast CCS2', powerKw: 60, totalBays: 2, availableBays: 2, status: 'operational', lng: 38, lat: 26 },
      { id: 'CHG-03', organizationId: 'ORG-001', name: 'Casisang AC Bay', municipality: 'Malaybalay City', chargerType: 'AC Type 2', powerKw: 22, totalBays: 2, availableBays: 2, status: 'operational', lng: 34, lat: 24 },
      { id: 'CHG-04', organizationId: 'ORG-001', name: 'Maramag Standby Hub', municipality: 'Maramag', chargerType: 'AC Type 2', powerKw: 22, totalBays: 2, availableBays: 2, status: 'maintenance', lng: 42, lat: 74 },
    ],
    drivers: [
      { id: 'DRV-01', organizationId: 'ORG-001', name: 'Marco Reyes', licenseNo: 'K02-18-041922', phoneMasked: '+63 917 *** 1041', unit: 'EV-01', online: true, tripsToday: 6, earnings: 640, battery: 82, status: 'available', rating: 4.95, badgeLabel: 'EXCELLENT DRIVER', avatarColor: '#184a3a', availableFrom: '05:00', availableUntil: '22:00' },
      { id: 'DRV-02', organizationId: 'ORG-001', name: 'Jessa Lim', licenseNo: 'K02-19-052811', phoneMasked: '+63 917 *** 2088', unit: 'EV-02', online: true, tripsToday: 5, earnings: 520, battery: 64, status: 'on-trip', rating: 4.92, badgeLabel: 'VERIFIED DRIVER', avatarColor: '#1f6a52', availableFrom: '06:00', availableUntil: '21:00' },
      { id: 'DRV-03', organizationId: 'ORG-001', name: 'Rodel Tan', licenseNo: 'K02-17-031109', phoneMasked: '+63 917 *** 3319', unit: 'EV-03', online: true, tripsToday: 4, earnings: 430, battery: 91, status: 'available', rating: 4.88, badgeLabel: 'EXCELLENT DRIVER', avatarColor: '#245b43', availableFrom: '05:00', availableUntil: '22:00' },
      { id: 'DRV-04', organizationId: 'ORG-001', name: 'Ana Cruz', licenseNo: 'K02-20-068240', phoneMasked: '+63 917 *** 4490', unit: 'EV-04', online: false, tripsToday: 3, earnings: 310, battery: 18, status: 'charging', rating: 4.94, badgeLabel: 'CHARGING HUB', avatarColor: '#8f5d1a', availableFrom: '07:00', availableUntil: '20:00' },
      { id: 'DRV-05', organizationId: 'ORG-001', name: 'Leo Dela Pena', licenseNo: 'K02-18-071904', phoneMasked: '+63 917 *** 5512', unit: 'EV-05', online: true, tripsToday: 5, earnings: 555, battery: 57, status: 'on-trip', rating: 4.90, badgeLabel: 'VERIFIED DRIVER', avatarColor: '#1f5e7a', availableFrom: '06:00', availableUntil: '22:00' },
      { id: 'DRV-06', organizationId: 'ORG-001', name: 'Nina Gomez', licenseNo: 'K02-21-019283', phoneMasked: '+63 917 *** 6621', unit: 'EV-06', online: true, tripsToday: 4, earnings: 480, battery: 76, status: 'available', rating: 4.96, badgeLabel: 'TOP RATED', avatarColor: '#184a3a', availableFrom: '05:30', availableUntil: '21:30' },
      { id: 'DRV-07', organizationId: 'ORG-001', name: 'Paul Santos', licenseNo: 'K02-16-028192', phoneMasked: '+63 917 *** 7743', unit: 'EV-07', online: false, tripsToday: 0, earnings: 0, battery: 45, status: 'offline', rating: 4.85, badgeLabel: 'OFF SHIFT', avatarColor: '#475569', availableFrom: '08:00', availableUntil: '18:00' },
      { id: 'DRV-08', organizationId: 'ORG-001', name: 'Mila Robles', licenseNo: 'K02-20-099124', phoneMasked: '+63 917 *** 8854', unit: 'EV-08', online: true, tripsToday: 2, earnings: 210, battery: 22, status: 'low-battery', rating: 4.91, badgeLabel: 'LOW BATTERY', avatarColor: '#9f1239', availableFrom: '06:00', availableUntil: '20:00' },
    ],
    fleet: [
      { id: 'EV-01', organizationId: 'ORG-001', plate: 'BKM 1001', model: 'BYD E6', driverId: 'DRV-01', driver: 'Marco Reyes', status: 'available', battery: 82, rangeKm: 210, location: 'Valencia City Plaza', zone: 'Valencia', lat: 48, lng: 62, currentLat: 7.9064, currentLng: 125.0942, ltfrbCaseNo: 'RX-2026-0101', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-15', tripId: null },
      { id: 'EV-02', organizationId: 'ORG-001', plate: 'BKM 1002', model: 'Nissan Leaf', driverId: 'DRV-02', driver: 'Jessa Lim', status: 'on-trip', battery: 64, rangeKm: 150, location: 'Sayre Hwy / Poblacion', zone: 'Valencia', lat: 42, lng: 55, currentLat: 7.9140, currentLng: 125.0960, ltfrbCaseNo: 'RX-2026-0102', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-15', tripId: 'BK-2041' },
      { id: 'EV-03', organizationId: 'ORG-001', plate: 'BKM 1003', model: 'BYD Dolphin', driverId: 'DRV-03', driver: 'Rodel Tan', status: 'available', battery: 91, rangeKm: 260, location: 'Malaybalay Terminal', zone: 'Malaybalay', lat: 28, lng: 44, currentLat: 8.1510, currentLng: 125.1288, ltfrbCaseNo: 'RX-2026-0103', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-18', tripId: null },
      { id: 'EV-04', organizationId: 'ORG-001', plate: 'BKM 1004', model: 'BYD E6', driverId: 'DRV-04', driver: 'Ana Cruz', status: 'charging', battery: 18, rangeKm: 38, location: 'Valencia Charging Hub', zone: 'Valencia', lat: 55, lng: 70, currentLat: 7.9012, currentLng: 125.0985, ltfrbCaseNo: 'RX-2026-0104', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-18', tripId: null },
      { id: 'EV-05', organizationId: 'ORG-001', plate: 'BKM 1005', model: 'Nissan Leaf', driverId: 'DRV-05', driver: 'Leo Dela Pena', status: 'on-trip', battery: 57, rangeKm: 120, location: 'Malaybalay - Casisang', zone: 'Malaybalay', lat: 22, lng: 35, currentLat: 8.1325, currentLng: 125.1255, ltfrbCaseNo: 'RX-2026-0105', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-20', tripId: 'BK-2042' },
      { id: 'EV-06', organizationId: 'ORG-001', plate: 'BKM 1006', model: 'BYD Dolphin', driverId: 'DRV-06', driver: 'Nina Gomez', status: 'available', battery: 76, rangeKm: 195, location: 'Aglayan', zone: 'Malaybalay', lat: 35, lng: 52, currentLat: 8.0422, currentLng: 125.1342, ltfrbCaseNo: 'RX-2026-0106', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-20', tripId: null },
      { id: 'EV-07', organizationId: 'ORG-001', plate: 'BKM 1007', model: 'BYD E6', driverId: 'DRV-07', driver: 'Paul Santos', status: 'offline', battery: 45, rangeKm: 100, location: 'Maramag Depot', zone: 'Maramag', lat: 70, lng: 40, currentLat: 7.7633, currentLng: 125.0047, ltfrbCaseNo: 'RX-2026-0107', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-22', tripId: null },
      { id: 'EV-08', organizationId: 'ORG-001', plate: 'BKM 1008', model: 'Nissan Leaf', driverId: 'DRV-08', driver: 'Mila Robles', status: 'low-battery', battery: 22, rangeKm: 48, location: 'Valencia - Hagkol', zone: 'Valencia', lat: 52, lng: 78, currentLat: 7.9110, currentLng: 125.1190, ltfrbCaseNo: 'RX-2026-0108', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-22', tripId: null },
    ],
    discountPolicies: [
      { id: 'DISC-SC', organizationId: 'ORG-001', name: 'Senior Citizen (RA 9994)', discountPct: 20, requiresIdCheck: true, isActive: true },
      { id: 'DISC-PWD', organizationId: 'ORG-001', name: 'Persons with Disability (RA 10754)', discountPct: 20, requiresIdCheck: true, isActive: true },
      { id: 'DISC-STU', organizationId: 'ORG-001', name: 'Student Fare Discount', discountPct: 20, requiresIdCheck: true, isActive: true },
    ],
    gpsLogs: [
      { id: 'GPS-01', organizationId: 'ORG-001', vehicleId: 'EV-01', driverId: 'DRV-01', lat: 7.9064, lng: 125.0942, speedKph: 0, recordedAt: min(2) },
      { id: 'GPS-02', organizationId: 'ORG-001', vehicleId: 'EV-02', driverId: 'DRV-02', lat: 7.9140, lng: 125.0960, speedKph: 32, recordedAt: min(1) },
    ],
    rangePolicy: {
      organizationId: 'ORG-001',
      pickupEstimateKm: 2,
      chargingAccessKm: 10,
      reserveKm: 10,
      lowBatteryThresholdPct: 25,
      updatedBy: 'System seed',
    },
    bookings: [
      { id: 'BK-2043', organizationId: 'ORG-001', passengerUserId: 'USR-PAX-01', passenger: 'Alex Santos', passengerPhoneMasked: '+63 917 *** 9001', pickup: 'Valencia City Plaza', dropoff: 'Malaybalay Public Market', serviceAreaId: 'AREA-VAL', fare: 180, meterFare: null, discount: 0, discountReason: 'None', status: 'pending', stage: 'pending', channel: 'app', payment: 'Cash', requestedAt: '09:38 AM', requestedAtIso: min(3), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-01', driverResponse: 'pending', driverRespondedAtIso: null, assignmentMode: 'passenger_selected', matchedAtIso: null, acceptedAtIso: null, pickedUpAtIso: null, tripStartedAtIso: null, completedAtIso: null, distanceKm: 24, etaMin: 6, rangeRequired: 46, suggestedUnit: 'EV-01', unit: 'EV-01', vehicleModel: 'BYD E6', vehiclePlate: 'BKM 1001', driverId: 'DRV-01', driver: 'Marco Reyes', note: 'Awaiting Marco Reyes acceptance', feedback: null },
      { id: 'BK-2042', organizationId: 'ORG-001', passengerUserId: null, passenger: 'Maria D.', passengerPhoneMasked: '+63 917 *** 9012', pickup: 'Malaybalay Terminal', dropoff: 'Casisang', serviceAreaId: 'AREA-MAL', fare: 75, meterFare: null, discount: 0, discountReason: 'None', status: 'in-progress', stage: 'in-progress', channel: 'app', payment: 'QR Ph', requestedAt: '09:24 AM', requestedAtIso: min(22), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-05', driverResponse: 'accepted', driverRespondedAtIso: min(20), assignmentMode: 'passenger_selected', matchedAtIso: min(21), acceptedAtIso: min(20), pickedUpAtIso: min(15), tripStartedAtIso: min(14), completedAtIso: null, distanceKm: 6, etaMin: 0, rangeRequired: 28, suggestedUnit: 'EV-05', unit: 'EV-05', vehicleModel: 'Nissan Leaf', vehiclePlate: 'BKM 1005', driverId: 'DRV-05', driver: 'Leo Dela Pena', note: null, feedback: null },
      { id: 'BK-2041', organizationId: 'ORG-001', passengerUserId: null, passenger: 'Jun P.', passengerPhoneMasked: '+63 917 *** 9045', pickup: 'Poblacion Valencia', dropoff: 'Lumbo', serviceAreaId: 'AREA-VAL', fare: 60, meterFare: null, discount: 0, discountReason: 'None', status: 'in-progress', stage: 'in-progress', channel: 'street-hail', payment: 'Cash', requestedAt: '09:15 AM', requestedAtIso: min(30), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-02', driverResponse: 'accepted', driverRespondedAtIso: min(30), assignmentMode: 'street_hail', matchedAtIso: min(30), acceptedAtIso: min(30), pickedUpAtIso: min(29), tripStartedAtIso: min(28), completedAtIso: null, distanceKm: 4, etaMin: 0, rangeRequired: 26, suggestedUnit: 'EV-02', unit: 'EV-02', vehicleModel: 'Nissan Leaf', vehiclePlate: 'BKM 1002', driverId: 'DRV-02', driver: 'Jessa Lim', note: null, feedback: null },
      { id: 'BK-2040', organizationId: 'ORG-001', passengerUserId: 'USR-PAX-01', passenger: 'Grace T.', passengerPhoneMasked: '+63 917 *** 9077', pickup: 'Valencia Public Market', dropoff: 'San Carlos', serviceAreaId: 'AREA-VAL', fare: 95, meterFare: 95, discount: 0, discountReason: 'None', status: 'completed', stage: 'completed', channel: 'app', payment: 'QR Ph', requestedAt: '08:50 AM', requestedAtIso: min(70), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-01', driverResponse: 'accepted', driverRespondedAtIso: min(69), assignmentMode: 'passenger_selected', matchedAtIso: new Date(now - 69.5 * 60000).toISOString(), acceptedAtIso: min(69), pickedUpAtIso: min(63), tripStartedAtIso: min(62), completedAtIso: min(45), distanceKm: 9, etaMin: 0, rangeRequired: 31, suggestedUnit: 'EV-01', unit: 'EV-01', vehicleModel: 'BYD E6', vehiclePlate: 'BKM 1001', driverId: 'DRV-01', driver: 'Marco Reyes', note: null, feedback: { rating: 5, comment: 'Quiet ride and polite driver.' } },
      { id: 'BK-2039', organizationId: 'ORG-001', passengerUserId: null, passenger: 'Ronald M.', passengerPhoneMasked: '+63 917 *** 9088', pickup: 'Malaybalay Plaza', dropoff: 'Sumpong', serviceAreaId: 'AREA-MAL', fare: 55, meterFare: 55, discount: 0, discountReason: 'None', status: 'completed', stage: 'completed', channel: 'hotline', payment: 'Cash', requestedAt: '08:30 AM', requestedAtIso: min(95), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-03', driverResponse: 'accepted', driverRespondedAtIso: min(94), assignmentMode: 'dispatch_manual', matchedAtIso: new Date(now - 94.5 * 60000).toISOString(), acceptedAtIso: min(94), pickedUpAtIso: min(88), tripStartedAtIso: min(87), completedAtIso: min(75), distanceKm: 3, etaMin: 0, rangeRequired: 25, suggestedUnit: 'EV-03', unit: 'EV-03', vehicleModel: 'BYD Dolphin', vehiclePlate: 'BKM 1003', driverId: 'DRV-03', driver: 'Rodel Tan', note: null, feedback: null },
      { id: 'BK-2038', organizationId: 'ORG-001', passengerUserId: 'USR-PAX-01', passenger: 'Liza K.', passengerPhoneMasked: '+63 917 *** 9099', pickup: 'Aglayan', dropoff: 'Valencia City Plaza', serviceAreaId: 'AREA-MAL', fare: 85, meterFare: 85, discount: 0, discountReason: 'None', status: 'completed', stage: 'completed', channel: 'app', payment: 'Cash', requestedAt: '08:05 AM', requestedAtIso: min(125), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-06', driverResponse: 'accepted', driverRespondedAtIso: min(124), assignmentMode: 'passenger_selected', matchedAtIso: new Date(now - 124.6 * 60000).toISOString(), acceptedAtIso: min(124), pickedUpAtIso: min(118), tripStartedAtIso: min(117), completedAtIso: min(100), distanceKm: 8, etaMin: 0, rangeRequired: 30, suggestedUnit: 'EV-06', unit: 'EV-06', vehicleModel: 'BYD Dolphin', vehiclePlate: 'BKM 1006', driverId: 'DRV-06', driver: 'Nina Gomez', note: null, feedback: null },
    ],
    bookingSchedules: [
      { id: 'SCH-2042', organizationId: 'ORG-001', bookingId: 'BK-2042', driverId: 'DRV-05', vehicleId: 'EV-05', scheduledStart: min(22), scheduledEnd: new Date(now + 30 * 60000).toISOString(), scheduleStatus: 'active' },
      { id: 'SCH-2041', organizationId: 'ORG-001', bookingId: 'BK-2041', driverId: 'DRV-02', vehicleId: 'EV-02', scheduledStart: min(30), scheduledEnd: new Date(now + 20 * 60000).toISOString(), scheduleStatus: 'active' },
    ],
    driverAssignments: [
      { id: 'ASG-2043', organizationId: 'ORG-001', bookingId: 'BK-2043', driverId: 'DRV-01', vehicleId: 'EV-01', assignmentMode: 'passenger_selected', assignedByUserId: 'USR-PAX-01', assignedByRole: 'passenger', createdAt: min(3) },
    ],
    bookingResponses: [
      { id: 'RSP-2042', organizationId: 'ORG-001', bookingId: 'BK-2042', driverId: 'DRV-05', response: 'accepted', reason: '', respondedAt: min(20) },
      { id: 'RSP-2040', organizationId: 'ORG-001', bookingId: 'BK-2040', driverId: 'DRV-01', response: 'accepted', reason: '', respondedAt: min(69) },
    ],
    bookingStatusHistory: [
      { id: 'BSH-001', organizationId: 'ORG-001', bookingId: 'BK-2043', fromStatus: null, toStatus: 'pending', changedByUserId: 'USR-PAX-01', changedByRole: 'passenger', note: 'Passenger selected Marco Reyes (EV-01); awaiting driver response', changedAt: min(3) },
      { id: 'BSH-002', organizationId: 'ORG-001', bookingId: 'BK-2042', fromStatus: 'arrived', toStatus: 'in-progress', changedByUserId: 'USR-DRV-05', changedByRole: 'driver', note: 'Trip started', changedAt: min(14) },
    ],
    ledger: [
      { id: 'TX-901', organizationId: 'ORG-001', trip: 'BK-2040', driverId: 'DRV-01', driver: 'Marco Reyes', amount: 95, meterFare: 95, discount: 0, method: 'QR Ph (verified)', paymentPhase: 'phase1_manual', receiptRef: 'QRPH-20261214-901', driverReceiptVerified: true, status: 'reconciled', verifiedBy: 'Marites Lim', time: '09:10 AM' },
      { id: 'TX-900', organizationId: 'ORG-001', trip: 'BK-2039', driverId: 'DRV-03', driver: 'Rodel Tan', amount: 55, meterFare: 55, discount: 0, method: 'Cash', paymentPhase: 'phase1_manual', receiptRef: 'CASH-2039', driverReceiptVerified: true, status: 'reconciled', verifiedBy: 'Marites Lim', time: '08:48 AM' },
      { id: 'TX-899', organizationId: 'ORG-001', trip: 'BK-2038', driverId: 'DRV-06', driver: 'Nina Gomez', amount: 85, meterFare: 85, discount: 0, method: 'Cash', paymentPhase: 'phase1_manual', receiptRef: 'CASH-2038', driverReceiptVerified: true, status: 'reconciled', verifiedBy: 'Marites Lim', time: '08:28 AM' },
      { id: 'TX-898', organizationId: 'ORG-001', trip: 'BK-2037', driverId: 'DRV-02', driver: 'Jessa Lim', amount: 60, meterFare: 60, discount: 0, method: 'QR Ph (pending)', paymentPhase: 'phase1_manual', receiptRef: 'QRPH-20261214-898', driverReceiptVerified: true, status: 'pending-verify', verifiedBy: null, time: '07:55 AM' },
    ],
    remittances: [
      { id: 'REM-101', organizationId: 'ORG-001', driverId: 'DRV-03', driverName: 'Rodel Tan', shiftDate: new Date(now).toISOString().slice(0, 10), cashCollectedPhp: 380, qrCollectedPhp: 190, remittedAmountPhp: 380, referenceNo: 'COOP-DEP-410', notes: 'Morning shift cash remittance', status: 'verified', verifiedBy: 'Marites Lim', createdAt: min(55) },
      { id: 'REM-102', organizationId: 'ORG-001', driverId: 'DRV-06', driverName: 'Nina Gomez', shiftDate: new Date(now).toISOString().slice(0, 10), cashCollectedPhp: 480, qrCollectedPhp: 0, remittedAmountPhp: 480, referenceNo: 'COOP-DEP-411', notes: 'Midday batch cash turnover', status: 'submitted', verifiedBy: null, createdAt: min(18) },
    ],
    chargingSessions: [
      { id: 'CS-01', organizationId: 'ORG-001', vehicleId: 'EV-04', stationId: 'CHG-01', stationName: 'Valencia Charging Hub', driverId: 'DRV-04', driverName: 'Ana Cruz', startBatteryPct: 14, endBatteryPct: null, energyKwh: null, status: 'charging', notes: 'Mid-shift fast charge at Valencia Hub', startedAt: min(14), endedAt: null },
    ],
    downtimeRecords: [
      { id: 'DT-01', organizationId: 'ORG-001', vehicleId: 'EV-04', reason: 'charging', notes: 'Active DC fast charging at Valencia Charging Hub', startedAt: min(14), resolvedAt: null, resolvedBy: null },
      { id: 'DT-02', organizationId: 'ORG-001', vehicleId: 'EV-08', reason: 'low-battery', notes: 'Battery at 22% (48 km) — restricted by Range Guard pending recharge', startedAt: min(6), resolvedAt: null, resolvedBy: null },
    ],
    notifications: [
      { id: 'NTF-1', organizationId: 'ORG-001', type: 'alert', targetRole: 'all', read: false, text: 'EV-08 battery at 22% (48 km) — restricted from long trips.', time: '2 min ago' },
      { id: 'NTF-2', organizationId: 'ORG-001', type: 'info', targetRole: 'all', read: false, text: 'EV-04 charging at Valencia Charging Hub (18%).', time: '10 min ago' },
      { id: 'NTF-3', organizationId: 'ORG-001', type: 'success', targetRole: 'all', read: false, text: 'BK-2040 completed and reconciled (QR Ph).', time: '25 min ago' },
    ],
    auditLogs: [
      { id: 'AUD-001', organizationId: 'ORG-001', actorUserId: 'USR-FIN', actorName: 'Marites Lim', actorRole: 'finance', action: 'payment.reconcile', entityType: 'payment', entityId: 'TX-901', details: { bookingId: 'BK-2040', method: 'QR Ph', amount: 95 }, createdAt: min(40) },
      { id: 'AUD-002', organizationId: 'ORG-001', actorUserId: 'USR-DSP', actorName: 'Carlo Vega', actorRole: 'dispatch', action: 'booking.assign', entityType: 'booking', entityId: 'BK-2042', details: { vehicleId: 'EV-05', rangeRequiredKm: 28 }, createdAt: min(21) },
    ],
    governance: {
      organizationId: 'ORG-001',
      phase1CashEnabled: true,
      phase1QrPhEnabled: true,
      phase2Provider: 'none',
      phase2Approved: false,
      ltfrbRegionXConfirmed: false,
      manualDispatchFallback: false,
      ra10173DpoContact: 'dpo@buktramco.example.ph',
      updatedAt: min(120),
    },
    activity: [
      { day: 'Mon', digital: 34, streetHail: 18 },
      { day: 'Tue', digital: 42, streetHail: 22 },
      { day: 'Wed', digital: 39, streetHail: 20 },
      { day: 'Thu', digital: 55, streetHail: 24 },
      { day: 'Fri', digital: 68, streetHail: 31 },
      { day: 'Sat', digital: 74, streetHail: 38 },
      { day: 'Sun', digital: 52, streetHail: 27 },
    ],
  };
}
