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
      { id: 'ORG-001', name: 'BUKTRAMCO EV Taxi', region: 'Valencia & Malaybalay', units: 2, members: 16, status: 'Active', scope: 'Primary cooperative organization' },
    ],
    users: [
      { id: 'USR-SA', organizationId: 'ORG-001', fullName: 'System Technical Admin', email: 'techadmin@buktramco.ph', phoneMasked: '+63 917 *** 0001', role: 'super_admin', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-CA', organizationId: 'ORG-001', fullName: 'Ramon Villanueva', email: 'coopadmin@buktramco.ph', phoneMasked: '+63 917 *** 0002', role: 'cooperative_admin', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-EX', organizationId: 'ORG-001', fullName: 'Board Chairperson', email: 'board@buktramco.ph', phoneMasked: '+63 917 *** 0003', role: 'executive_management', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-MGT', organizationId: 'ORG-001', fullName: 'Elena Bautista', email: 'management@buktramco.ph', phoneMasked: '+63 917 *** 0101', role: 'operations_manager', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-FIN', organizationId: 'ORG-001', fullName: 'Marites Lim', email: 'finance@buktramco.ph', phoneMasked: '+63 917 *** 0301', role: 'finance', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DSP', organizationId: 'ORG-001', fullName: 'Carlo Vega', email: 'dispatch@buktramco.ph', phoneMasked: '+63 917 *** 0201', role: 'dispatch', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-FM', organizationId: 'ORG-001', fullName: 'Lester Dizon', email: 'fleet@buktramco.ph', phoneMasked: '+63 917 *** 0401', role: 'fleet_officer', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-CS', organizationId: 'ORG-001', fullName: 'Clarisse Navarro', email: 'support@buktramco.ph', phoneMasked: '+63 917 *** 0501', role: 'customer_support', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DRV-01', organizationId: 'ORG-001', fullName: 'Marco Reyes', email: 'marco.reyes@buktramco.ph', phoneMasked: '+63 917 *** 1041', role: 'driver', driverId: 'DRV-01', passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-DRV-02', organizationId: 'ORG-001', fullName: 'Jessa Lim', email: 'jessa.lim@buktramco.ph', phoneMasked: '+63 917 *** 2088', role: 'driver', driverId: 'DRV-02', passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
      { id: 'USR-PAX-01', organizationId: 'ORG-001', fullName: 'Alex Santos', email: 'alex.santos@passenger.ph', phoneMasked: '+63 917 *** 9001', role: 'passenger', driverId: null, passwordHash: 'demo:buktramco2026', ra10173ConsentAt: min(1440), isActive: true },
    ],
    serviceAreas: [
      { id: 'AREA-VAL', organizationId: 'ORG-001', name: 'Valencia City', municipality: 'Valencia City', authorityStatus: 'pilot_active', authorityNote: 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.9064, centerLng: 125.0942, ltfrbConfirmed: false },
      { id: 'AREA-MAL', organizationId: 'ORG-001', name: 'Malaybalay City', municipality: 'Malaybalay City', authorityStatus: 'pilot_active', authorityNote: 'Initial pilot corridor active (subject to confirmed LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 8.1575, centerLng: 125.1278, ltfrbConfirmed: false },
      { id: 'AREA-MAR', organizationId: 'ORG-001', name: 'Maramag', municipality: 'Maramag', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed expansion corridor (pending Board & LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.7633, centerLng: 125.0047, ltfrbConfirmed: false },
      { id: 'AREA-DC', organizationId: 'ORG-001', name: 'Don Carlos', municipality: 'Don Carlos', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed expansion corridor (pending Board & LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.6836, centerLng: 124.9964, ltfrbConfirmed: false },
      { id: 'AREA-QUE', organizationId: 'ORG-001', name: 'Quezon', municipality: 'Quezon', authorityStatus: 'planned_authority_pending', authorityNote: 'Proposed expansion corridor (pending Board & LTFRB Region X authority)', baseFarePhp: 45, perKmPhp: 14, minFarePhp: 55, centerLat: 7.7306, centerLng: 125.0989, ltfrbConfirmed: false },
    ],
    chargingStations: [
      { id: 'CHG-01', organizationId: 'ORG-001', name: 'Valencia Charging Hub', municipality: 'Valencia City', chargerType: 'DC Fast CCS2', powerKw: 60, totalBays: 4, availableBays: 3, status: 'operational', lng: 70, lat: 56 },
      { id: 'CHG-02', organizationId: 'ORG-001', name: 'Malaybalay Depot Fast Charger', municipality: 'Malaybalay City', chargerType: 'DC Fast CCS2', powerKw: 60, totalBays: 2, availableBays: 2, status: 'operational', lng: 38, lat: 26 },
    ],
    drivers: [
      { id: 'DRV-01', organizationId: 'ORG-001', name: 'Marco Reyes', licenseNo: 'K02-18-041922', licenseExpiry: '2028-06-30', accreditationNo: 'BKM-ACC-001', accreditationExpiry: '2027-12-31', suspended: false, phoneMasked: '+63 917 *** 1041', unit: 'EV-01', online: true, tripsToday: 1, earnings: 95, battery: 84, status: 'available', rating: 4.95, badgeLabel: 'EXCELLENT DRIVER', avatarColor: '#184a3a', availableFrom: '05:00', availableUntil: '22:00' },
      { id: 'DRV-02', organizationId: 'ORG-001', name: 'Jessa Lim', licenseNo: 'K02-19-052811', licenseExpiry: '2028-04-15', accreditationNo: 'BKM-ACC-002', accreditationExpiry: '2027-12-31', suspended: false, phoneMasked: '+63 917 *** 2088', unit: 'EV-02', online: true, tripsToday: 1, earnings: 85, battery: 78, status: 'available', rating: 4.92, badgeLabel: 'VERIFIED DRIVER', avatarColor: '#1f6a52', availableFrom: '06:00', availableUntil: '21:00' },
    ],
    fleet: [
      { id: 'EV-01', organizationId: 'ORG-001', plate: 'BKM 1001', model: 'BYD E6', driverId: 'DRV-01', driver: 'Marco Reyes', status: 'available', battery: 84, rangeKm: 215, location: 'Valencia City Plaza', zone: 'Valencia', lat: 48, lng: 62, currentLat: 7.9064, currentLng: 125.0942, ltfrbCaseNo: 'RX-2026-0101', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-15', odometerKm: 18420, insuranceExpiry: '2027-03-15', registrationExpiry: '2027-02-28', lastInspectionAt: '2026-11-20', tripId: null },
      { id: 'EV-02', organizationId: 'ORG-001', plate: 'BKM 1002', model: 'Nissan Leaf', driverId: 'DRV-02', driver: 'Jessa Lim', status: 'available', battery: 78, rangeKm: 190, location: 'Malaybalay Terminal', zone: 'Malaybalay', lat: 28, lng: 44, currentLat: 8.1510, currentLng: 125.1288, ltfrbCaseNo: 'RX-2026-0102', franchiseStatus: 'Pending Region X validation', meterCalibratedAt: '2026-09-15', odometerKm: 22150, insuranceExpiry: '2027-01-10', registrationExpiry: '2027-01-25', lastInspectionAt: '2026-11-18', tripId: null },
    ],
    discountPolicies: [
      { id: 'DISC-SC', organizationId: 'ORG-001', name: 'Senior Citizen (RA 9994)', discountPct: 20, requiresIdCheck: true, isActive: true },
      { id: 'DISC-PWD', organizationId: 'ORG-001', name: 'Persons with Disability (RA 10754)', discountPct: 20, requiresIdCheck: true, isActive: true },
    ],
    gpsLogs: [
      { id: 'GPS-01', organizationId: 'ORG-001', vehicleId: 'EV-01', driverId: 'DRV-01', lat: 7.9064, lng: 125.0942, speedKph: 0, recordedAt: min(2) },
      { id: 'GPS-02', organizationId: 'ORG-001', vehicleId: 'EV-02', driverId: 'DRV-02', lat: 8.1510, lng: 125.1288, speedKph: 0, recordedAt: min(1) },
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
      { id: 'BK-2040', organizationId: 'ORG-001', passengerUserId: 'USR-PAX-01', passenger: 'Grace T.', passengerPhoneMasked: '+63 917 *** 9077', pickup: 'Valencia Public Market', dropoff: 'San Carlos', serviceAreaId: 'AREA-VAL', fare: 95, meterFare: 95, discount: 0, discountReason: 'None', status: 'completed', stage: 'completed', channel: 'app', payment: 'QR Ph', requestedAt: '08:50 AM', requestedAtIso: min(70), scheduledAtIso: null, isScheduled: false, selectedDriverId: 'DRV-01', driverResponse: 'accepted', driverRespondedAtIso: min(69), assignmentMode: 'passenger_selected', matchedAtIso: new Date(now - 69.5 * 60000).toISOString(), acceptedAtIso: min(69), pickedUpAtIso: min(63), tripStartedAtIso: min(62), completedAtIso: min(45), distanceKm: 9, etaMin: 0, rangeRequired: 31, suggestedUnit: 'EV-01', unit: 'EV-01', vehicleModel: 'BYD E6', vehiclePlate: 'BKM 1001', driverId: 'DRV-01', driver: 'Marco Reyes', note: null, feedback: { rating: 5, comment: 'Quiet ride and polite driver.' } },
    ],
    bookingSchedules: [],
    driverAssignments: [
      { id: 'ASG-2043', organizationId: 'ORG-001', bookingId: 'BK-2043', driverId: 'DRV-01', vehicleId: 'EV-01', assignmentMode: 'passenger_selected', assignedByUserId: 'USR-PAX-01', assignedByRole: 'passenger', createdAt: min(3) },
    ],
    bookingResponses: [
      { id: 'RSP-2040', organizationId: 'ORG-001', bookingId: 'BK-2040', driverId: 'DRV-01', response: 'accepted', reason: '', respondedAt: min(69) },
    ],
    bookingStatusHistory: [
      { id: 'BSH-001', organizationId: 'ORG-001', bookingId: 'BK-2043', fromStatus: null, toStatus: 'pending', changedByUserId: 'USR-PAX-01', changedByRole: 'passenger', note: 'Passenger selected Marco Reyes (EV-01); awaiting driver response', changedAt: min(3) },
      { id: 'BSH-002', organizationId: 'ORG-001', bookingId: 'BK-2040', fromStatus: 'in-progress', toStatus: 'completed', changedByUserId: 'USR-DRV-01', changedByRole: 'driver', note: 'Trip completed', changedAt: min(45) },
    ],
    ledger: [
      { id: 'TX-901', organizationId: 'ORG-001', trip: 'BK-2040', driverId: 'DRV-01', driver: 'Marco Reyes', amount: 95, meterFare: 95, discount: 0, method: 'QR Ph (verified)', paymentPhase: 'phase1_manual', receiptRef: 'QRPH-20261214-901', driverReceiptVerified: true, status: 'reconciled', verifiedBy: 'Marites Lim', time: '09:10 AM' },
    ],
    remittances: [
      { id: 'REM-101', organizationId: 'ORG-001', driverId: 'DRV-01', driverName: 'Marco Reyes', shiftDate: new Date(now).toISOString().slice(0, 10), cashCollectedPhp: 380, qrCollectedPhp: 95, remittedAmountPhp: 380, referenceNo: 'COOP-DEP-410', notes: 'Morning shift cash remittance', status: 'verified', verifiedBy: 'Marites Lim', createdAt: min(55) },
      { id: 'REM-102', organizationId: 'ORG-001', driverId: 'DRV-02', driverName: 'Jessa Lim', shiftDate: new Date(now).toISOString().slice(0, 10), cashCollectedPhp: 260, qrCollectedPhp: 0, remittedAmountPhp: 260, referenceNo: 'COOP-DEP-411', notes: 'Midday cash turnover', status: 'submitted', verifiedBy: null, createdAt: min(18) },
    ],
    chargingSessions: [],
    downtimeRecords: [],
    refunds: [],
    chargingExpenses: [
      { id: 'CHGEXP-01', organizationId: 'ORG-001', vehicleId: 'EV-01', stationName: 'Valencia Charging Hub', energyKwh: 38.5, amountPhp: 695, referenceNo: 'HUB-VAL-101', notes: 'Full shift DC fast top-up', recordedBy: 'Marites Lim', createdAt: min(120) },
    ],
    savedPlaces: [
      { id: 'PLC-HOME', userId: 'USR-PAX-01', label: 'Home', address: 'Valencia City Plaza' },
      { id: 'PLC-WORK', userId: 'USR-PAX-01', label: 'Work', address: 'Malaybalay Public Market' },
    ],
    savedCards: [],
    licensing: {
      organizationId: 'ORG-001',
      planName: 'Enterprise Mobility OS',
      status: 'Active',
      licensedUnits: 10,
      billingCycle: 'Annual',
      licenseKey: 'BKM-ENT-2026-001',
      expiresAt: '2027-12-31',
      updatedBy: 'System Technical Admin',
    },
    supportTickets: [
      { id: 'SUP-001', organizationId: 'ORG-001', requesterUserId: 'USR-PAX-01', requesterName: 'Alex Santos', requesterRole: 'passenger', bookingId: 'BK-2040', category: 'Lost & Found', priority: 'normal', subject: 'Umbrella inquiry from morning ride', description: 'Checking if a black folding umbrella was left in EV-01 after dropping at San Carlos.', status: 'resolved', assignedToRole: 'customer_support', resolutionNote: 'Confirmed with Marco Reyes; returned at Valencia City Plaza hub.', resolvedBy: 'Clarisse Navarro', createdAt: min(35), updatedAt: min(20) },
    ],
    notifications: [
      { id: 'NTF-1', organizationId: 'ORG-001', type: 'info', targetRole: 'all', read: false, text: 'EV-01 and EV-02 active on Valencia – Malaybalay corridor.', time: '5 min ago' },
      { id: 'NTF-2', organizationId: 'ORG-001', type: 'success', targetRole: 'all', read: false, text: 'BK-2040 completed and reconciled (QR Ph).', time: '25 min ago' },
    ],
    auditLogs: [
      { id: 'AUD-001', organizationId: 'ORG-001', actorUserId: 'USR-FIN', actorName: 'Marites Lim', actorRole: 'finance', action: 'payment.reconcile', entityType: 'payment', entityId: 'TX-901', details: { bookingId: 'BK-2040', method: 'QR Ph', amount: 95 }, createdAt: min(40) },
      { id: 'AUD-002', organizationId: 'ORG-001', actorUserId: 'USR-PAX-01', actorName: 'Alex Santos', actorRole: 'passenger', action: 'booking.create', entityType: 'booking', entityId: 'BK-2043', details: { driverId: 'DRV-01', unit: 'EV-01' }, createdAt: min(3) },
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
      { day: 'Mon', digital: 12, streetHail: 4 },
      { day: 'Tue', digital: 15, streetHail: 6 },
      { day: 'Wed', digital: 14, streetHail: 5 },
      { day: 'Thu', digital: 18, streetHail: 7 },
      { day: 'Fri', digital: 22, streetHail: 8 },
      { day: 'Sat', digital: 24, streetHail: 9 },
      { day: 'Sun', digital: 16, streetHail: 5 },
    ],
  };
}
