import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function getAppSurface() {
  if (typeof __APP_SURFACE__ !== 'undefined') return __APP_SURFACE__;
  if (typeof window !== 'undefined') {
    if (window.location.port === '5174') return 'mobile';
    if (window.location.port === '5176') return 'dispatch';
  }
  return 'admin';
}

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function peso(n) {
  return `₱${Number(n || 0).toLocaleString('en-PH')}`;
}

export const PILOT_LANDMARKS = [
  { name: 'Valencia City Plaza', municipality: 'Valencia City', x: 62, y: 48, lat: 7.9064, lng: 125.0942, kmMarker: 0 },
  { name: 'Valencia Public Market', municipality: 'Valencia City', x: 66, y: 52, lat: 7.9041, lng: 125.0928, kmMarker: 2 },
  { name: 'Valencia Charging Hub', municipality: 'Valencia City', x: 70, y: 55, lat: 7.9012, lng: 125.0985, kmMarker: 3 },
  { name: 'Lumbo', municipality: 'Valencia City', x: 60, y: 58, lat: 7.8935, lng: 125.0890, kmMarker: 4 },
  { name: 'San Carlos', municipality: 'Valencia City', x: 72, y: 44, lat: 7.9320, lng: 125.1095, kmMarker: 9 },
  { name: 'Aglayan', municipality: 'Malaybalay City', x: 52, y: 35, lat: 8.0422, lng: 125.1342, kmMarker: 14 },
  { name: 'Casisang', municipality: 'Malaybalay City', x: 35, y: 22, lat: 8.1325, lng: 125.1255, kmMarker: 21 },
  { name: 'Malaybalay Terminal', municipality: 'Malaybalay City', x: 44, y: 28, lat: 8.1510, lng: 125.1288, kmMarker: 23 },
  { name: 'Malaybalay Public Market', municipality: 'Malaybalay City', x: 42, y: 25, lat: 8.1575, lng: 125.1278, kmMarker: 24 },
  { name: 'Sumpong', municipality: 'Malaybalay City', x: 34, y: 18, lat: 8.1690, lng: 125.1180, kmMarker: 27 },
];

export const CORRIDOR_CENTER = [8.03, 125.11];

export function isBukidnonCoord(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= 5 && nLat <= 12 && nLng >= 120 && nLng <= 128;
}

export function percentToBukidnonLatLng(x = 50, y = 50) {
  const clampedX = Math.max(0, Math.min(100, Number(x) || 50));
  const clampedY = Math.max(0, Math.min(100, Number(y) || 50));
  const lat = 7.65 + ((100 - clampedY) / 100) * (8.20 - 7.65);
  const lng = 124.95 + (clampedX / 100) * (125.18 - 124.95);
  return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
}

export function toCorridorLatLng(point) {
  if (!point) return [7.9064, 125.0942];
  if (isBukidnonCoord(point.currentLat, point.currentLng)) {
    return [Number(point.currentLat), Number(point.currentLng)];
  }
  if (isBukidnonCoord(point.lat, point.lng)) {
    return [Number(point.lat), Number(point.lng)];
  }
  const label = String(point.name || point.label || point.pickup || point.address || '').toLowerCase();
  if (label) {
    const gps = label.match(/gps\s*\((-?[\d.]+),\s*(-?[\d.]+)\)/);
    if (gps && isBukidnonCoord(gps[1], gps[2])) return [Number(gps[1]), Number(gps[2])];
    const landmark = findPilotLandmark(label);
    if (landmark) return [landmark.lat, landmark.lng];
    if (label.includes('malaybalay')) return [8.1510, 125.1288];
    if (label.includes('valencia')) return [7.9012, 125.0985];
    if (label.includes('maramag')) return [7.7625, 125.0048];
  }
  if (point.x !== undefined || point.y !== undefined || point.lng !== undefined || point.lat !== undefined) {
    return percentToBukidnonLatLng(point.x ?? point.lng ?? 50, point.y ?? point.lat ?? 50);
  }
  return [7.9064, 125.0942];
}

export function findNearestLandmark(lat, lng) {
  let best = PILOT_LANDMARKS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const lm of PILOT_LANDMARKS) {
    const dist = Math.hypot(lm.lat - Number(lat), lm.lng - Number(lng));
    if (dist < bestDist) {
      bestDist = dist;
      best = lm;
    }
  }
  return best;
}

export function findPilotLandmark(label, fallback = null) {
  const normalized = String(label || '').trim().toLowerCase();
  if (!normalized) return fallback;
  return PILOT_LANDMARKS.find(l => normalized.includes(l.name.toLowerCase())) || fallback;
}

export function estimateDemoFare(pickup, dropoff) {
  const p = findPilotLandmark(pickup);
  const d = findPilotLandmark(dropoff);
  if (p && d) {
    const km = Math.max(3, Math.abs(p.kmMarker - d.kmMarker) || 3);
    return Math.round(Math.max(55, 45 + Math.max(0, km - 1) * 6.3) / 5) * 5;
  }
  return Math.max(55, Math.round((18 + (pickup?.trim().length || 0) % 5 + (dropoff?.trim().length || 0) % 7) * 5));
}

export function statusTone(status) {
  const map = {
    available: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    'on-trip': 'bg-sky-100 text-sky-800 ring-sky-200',
    charging: 'bg-amber-100 text-amber-800 ring-amber-200',
    offline: 'bg-slate-100 text-slate-600 ring-slate-200',
    maintenance: 'bg-rose-100 text-rose-800 ring-rose-200',
    'low-battery': 'bg-rose-100 text-rose-800 ring-rose-200',
    pending: 'bg-amber-100 text-amber-800 ring-amber-200',
    accepted: 'bg-blue-100 text-blue-800 ring-blue-200',
    declined: 'bg-rose-100 text-rose-800 ring-rose-200',
    timed_out: 'bg-orange-100 text-orange-800 ring-orange-200',
    reassigned: 'bg-indigo-100 text-indigo-800 ring-indigo-200',
    suspended: 'bg-rose-100 text-rose-800 ring-rose-200',
    confirmed: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    cancelled: 'bg-slate-200 text-slate-700 ring-slate-300',
    'driver-en-route': 'bg-indigo-100 text-indigo-800 ring-indigo-200',
    arrived: 'bg-cyan-100 text-cyan-800 ring-cyan-200',
    'in-progress': 'bg-sky-100 text-sky-800 ring-sky-200',
    completed: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    assigned: 'bg-violet-100 text-violet-800 ring-violet-200',
    reconciled: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    'pending-verify': 'bg-amber-100 text-amber-800 ring-amber-200',
    submitted: 'bg-amber-100 text-amber-800 ring-amber-200',
    verified: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    flagged: 'bg-rose-100 text-rose-800 ring-rose-200',
    open: 'bg-amber-100 text-amber-800 ring-amber-200',
    'in-review': 'bg-sky-100 text-sky-800 ring-sky-200',
    escalated: 'bg-rose-100 text-rose-800 ring-rose-200',
    resolved: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    closed: 'bg-slate-200 text-slate-700 ring-slate-300',
    operational: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    busy: 'bg-amber-100 text-amber-800 ring-amber-200',
    pilot_active: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    planned_authority_pending: 'bg-slate-100 text-slate-700 ring-slate-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
}

export function statusLabel(status) {
  if (status === 'timed_out') return 'Timed Out';
  if (status === 'suspended') return 'Suspended';
  if (status === 'pilot_active') return 'Active';
  if (status === 'planned_authority_pending') return 'Authority Pending';
  if (status === 'driver-en-route') return 'Driver En Route';
  if (status === 'in-progress') return 'In Progress';
  if (status === 'in-review') return 'In Review';
  if (status === 'pending-verify') return 'Pending Verify';
  return String(status || '').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function batteryColor(pct) {
  if (pct <= 25) return 'bg-rose-500';
  if (pct <= 45) return 'bg-amber-500';
  return 'bg-emerald-500';
}

export function csvEscape(value) {
  const raw = String(value ?? '');
  const safe = /^[\s]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * Generates and triggers a client-side CSV download from header/data rows.
 */
export function downloadCsv(filenamePrefix, rows) {
  const csv = rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const USER_PAYMENT_METHODS = [
  { id: 'Cash', label: 'Cash', shortDesc: 'Pay driver in-cab' },
  { id: 'Debit Card', label: 'Debit Card', shortDesc: 'Visa, Mastercard, BancNet' },
  { id: 'Credit Card', label: 'Credit Card', shortDesc: 'Visa, MC, Amex, JCB, UnionPay' },
  { id: 'GCash', label: 'GCash', shortDesc: 'Registered PH mobile wallet' },
  { id: 'QR Ph', label: 'QR Ph', shortDesc: 'Scan in-cab standee' },
];

export const MAJOR_CARD_NETWORKS = [
  'Visa',
  'Mastercard',
  'JCB',
  'American Express',
  'UnionPay',
  'Discover',
];

export const DEBIT_CARD_NETWORKS = [
  'Visa',
  'Mastercard',
  'BancNet',
  'UnionPay',
  'JCB',
];

export function isCardPaymentMethod(method) {
  return method === 'Debit Card' || method === 'Credit Card';
}


export function formatPaymentDisplay(payment = 'Cash', cardBrand = null, cardLast4 = null, gcashPhoneMasked = null) {
  if (payment === 'GCash') {
    if (gcashPhoneMasked) return `GCash (${gcashPhoneMasked})`;
    if (cardLast4) return `GCash (•••• ${cardLast4})`;
    return 'GCash';
  }
  if (!isCardPaymentMethod(payment)) return payment || 'Cash';
  const details = [cardBrand, cardLast4 ? `•••• ${cardLast4}` : null].filter(Boolean).join(' ');
  return details ? `${payment} (${details})` : payment;
}
