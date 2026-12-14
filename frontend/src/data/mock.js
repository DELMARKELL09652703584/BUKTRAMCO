export const fleet = [
  { id: 'EV-01', plate: 'BKM 1001', model: 'BYD E6', driver: 'Marco Reyes', status: 'available', battery: 82, rangeKm: 210, location: 'Valencia City Plaza', zone: 'Valencia', lat: 48, lng: 62 },
  { id: 'EV-02', plate: 'BKM 1002', model: 'Nissan Leaf', driver: 'Jessa Lim', status: 'on-trip', battery: 64, rangeKm: 150, location: 'Sayre Hwy / Poblacion', zone: 'Valencia', lat: 42, lng: 55, tripId: 'BK-2041' },
  { id: 'EV-03', plate: 'BKM 1003', model: 'BYD Dolphin', driver: 'Rodel Tan', status: 'available', battery: 91, rangeKm: 260, location: 'Malaybalay Terminal', zone: 'Malaybalay', lat: 28, lng: 44 },
  { id: 'EV-04', plate: 'BKM 1004', model: 'BYD E6', driver: 'Ana Cruz', status: 'charging', battery: 18, rangeKm: 38, location: 'Valencia Charging Hub', zone: 'Valencia', lat: 55, lng: 70 },
  { id: 'EV-05', plate: 'BKM 1005', model: 'Nissan Leaf', driver: 'Leo Dela Pena', status: 'on-trip', battery: 57, rangeKm: 120, location: 'Malaybalay - Casisang', zone: 'Malaybalay', lat: 22, lng: 35, tripId: 'BK-2042' },
  { id: 'EV-06', plate: 'BKM 1006', model: 'BYD Dolphin', driver: 'Nina Gomez', status: 'available', battery: 76, rangeKm: 195, location: 'Aglayan', zone: 'Malaybalay', lat: 35, lng: 52 },
  { id: 'EV-07', plate: 'BKM 1007', model: 'BYD E6', driver: 'Paul Santos', status: 'offline', battery: 45, rangeKm: 100, location: 'Maramag Depot', zone: 'Maramag', lat: 70, lng: 40 },
  { id: 'EV-08', plate: 'BKM 1008', model: 'Nissan Leaf', driver: 'Mila Robles', status: 'low-battery', battery: 22, rangeKm: 48, location: 'Valencia - Hagkol', zone: 'Valencia', lat: 52, lng: 78 },
];

export const bookings = [
  { id: 'BK-2043', passenger: 'Alex Santos', pickup: 'Valencia City Plaza', dropoff: 'Malaybalay Public Market', fare: 180, status: 'pending', channel: 'app', payment: 'Cash', requestedAt: '09:38 AM', distanceKm: 24, etaMin: 6, suggestedUnit: 'EV-01' },
  { id: 'BK-2042', passenger: 'Maria D.', pickup: 'Malaybalay Terminal', dropoff: 'Casisang', fare: 75, status: 'in-transit', channel: 'app', payment: 'QR Ph', requestedAt: '09:24 AM', distanceKm: 6, etaMin: 0, suggestedUnit: 'EV-05', driver: 'Leo Dela Pena' },
  { id: 'BK-2041', passenger: 'Jun P.', pickup: 'Poblacion Valencia', dropoff: 'Lumbo', fare: 60, status: 'in-transit', channel: 'street-hail', payment: 'Cash', requestedAt: '09:15 AM', distanceKm: 4, etaMin: 0, suggestedUnit: 'EV-02', driver: 'Jessa Lim' },
  { id: 'BK-2040', passenger: 'Grace T.', pickup: 'Valencia Public Market', dropoff: 'San Carlos', fare: 95, status: 'completed', channel: 'app', payment: 'QR Ph', requestedAt: '08:50 AM', distanceKm: 9, etaMin: 0, suggestedUnit: 'EV-01', driver: 'Marco Reyes' },
  { id: 'BK-2039', passenger: 'Ronald M.', pickup: 'Malaybalay Plaza', dropoff: 'Sumpong', fare: 55, status: 'completed', channel: 'hotline', payment: 'Cash', requestedAt: '08:30 AM', distanceKm: 3, etaMin: 0, suggestedUnit: 'EV-03', driver: 'Rodel Tan' },
  { id: 'BK-2038', passenger: 'Liza K.', pickup: 'Aglayan', dropoff: 'Valencia City Plaza', fare: 85, status: 'completed', channel: 'app', payment: 'Cash', requestedAt: '08:05 AM', distanceKm: 8, etaMin: 0, suggestedUnit: 'EV-06', driver: 'Nina Gomez' },
];

export const activity = [
  { day: 'Mon', digital: 34, streetHail: 18 },
  { day: 'Tue', digital: 42, streetHail: 22 },
  { day: 'Wed', digital: 39, streetHail: 20 },
  { day: 'Thu', digital: 55, streetHail: 24 },
  { day: 'Fri', digital: 68, streetHail: 31 },
  { day: 'Sat', digital: 74, streetHail: 38 },
  { day: 'Sun', digital: 52, streetHail: 27 },
];

export const ledger = [
  { id: 'TX-901', trip: 'BK-2040', driver: 'Marco Reyes', amount: 95, method: 'QR Ph (verified)', status: 'reconciled', time: '09:10 AM' },
  { id: 'TX-900', trip: 'BK-2039', driver: 'Rodel Tan', amount: 55, method: 'Cash', status: 'reconciled', time: '08:48 AM' },
  { id: 'TX-899', trip: 'BK-2038', driver: 'Nina Gomez', amount: 85, method: 'Cash', status: 'reconciled', time: '08:28 AM' },
  { id: 'TX-898', trip: 'BK-2037', driver: 'Jessa Lim', amount: 60, method: 'QR Ph (pending)', status: 'pending-verify', time: '07:55 AM' },
];

export const notifications = [
  { id: 1, type: 'alert', text: 'EV-08 battery at 22% (48 km) — restricted from long trips.', time: '2 min ago' },
  { id: 2, type: 'info', text: 'EV-04 charging at Valencia Charging Hub (18%).', time: '10 min ago' },
  { id: 3, type: 'success', text: 'BK-2040 completed and reconciled (QR Ph).', time: '25 min ago' },
];

export const drivers = [
  { name: 'Marco Reyes', unit: 'EV-01', status: 'available', tripsToday: 6, earnings: 640, battery: 82 },
  { name: 'Jessa Lim', unit: 'EV-02', status: 'on-trip', tripsToday: 5, earnings: 520, battery: 64 },
  { name: 'Rodel Tan', unit: 'EV-03', status: 'available', tripsToday: 4, earnings: 430, battery: 91 },
  { name: 'Ana Cruz', unit: 'EV-04', status: 'charging', tripsToday: 3, earnings: 310, battery: 18 },
  { name: 'Leo Dela Pena', unit: 'EV-05', status: 'on-trip', tripsToday: 5, earnings: 555, battery: 57 },
  { name: 'Nina Gomez', unit: 'EV-06', status: 'available', tripsToday: 4, earnings: 480, battery: 76 },
  { name: 'Paul Santos', unit: 'EV-07', status: 'offline', tripsToday: 0, earnings: 0, battery: 45 },
  { name: 'Mila Robles', unit: 'EV-08', status: 'available', tripsToday: 2, earnings: 210, battery: 22 },
];
