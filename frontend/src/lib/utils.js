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
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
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

export function detectCardNetwork(input = '') {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^35(2[89]|[3-8])/.test(digits)) return 'JCB';
  if (/^(62|81)/.test(digits)) return 'UnionPay';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover';
  return null;
}

export function formatCardNumberInput(raw = '', brand = '') {
  const digits = String(raw || '').replace(/\D/g, '');
  const detected = detectCardNetwork(digits) || brand;
  const maxLen = detected === 'American Express' ? 15 : 19;
  const clipped = digits.slice(0, maxLen);
  if (detected === 'American Express') {
    const p1 = clipped.slice(0, 4);
    const p2 = clipped.slice(4, 10);
    const p3 = clipped.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  return clipped.replace(/(.{4})/g, '$1 ').trim();
}

export function formatCardExpiryInput(raw = '', prev = '') {
  const cleanRaw = String(raw || '');
  if (prev && cleanRaw.length < prev.length && prev.endsWith('/')) {
    const trimmed = prev.slice(0, -1).replace(/\D/g, '');
    return trimmed.slice(0, 1);
  }
  const digits = cleanRaw.replace(/\D/g, '').slice(0, 4);
  if (digits.length === 0) return '';
  if (digits.length === 1) {
    return Number(digits) > 1 ? `0${digits}/` : digits;
  }
  const mm = digits.slice(0, 2);
  const yy = digits.slice(2, 4);
  return digits.length === 2 && prev.length < cleanRaw.length
    ? `${mm}/`
    : yy ? `${mm}/${yy}` : `${mm}/`;
}

export function formatPhMobileInput(raw = '') {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('63')) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.startsWith('9') && digits.length <= 10) {
    digits = `0${digits}`;
  }
  digits = digits.slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
}

export function isValidLuhn(cardDigits = '') {
  const digits = String(cardDigits || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardPayment({
  cardBrand = 'Visa',
  cardNumber = '',
  cardholderName = '',
  cardExpiry = '',
  cardCvv = '',
  usingSavedCard = false,
} = {}) {
  const errors = {};
  const digits = String(cardNumber || '').replace(/\D/g, '');
  const detectedBrand = detectCardNetwork(digits) || cardBrand;
  const expectedCvvLen = detectedBrand === 'American Express' ? 4 : 3;

  if (!usingSavedCard || digits.length > 0) {
    if (digits.length < 13 || digits.length > 19) {
      errors.cardNumber = 'Enter a complete 13 to 19-digit card number.';
    } else if (detectedBrand === 'American Express' && digits.length !== 15) {
      errors.cardNumber = 'American Express numbers must be 15 digits.';
    } else if (!isValidLuhn(digits)) {
      errors.cardNumber = 'Card number appears invalid — double-check the digits.';
    }

    if (String(cardholderName || '').trim().length < 2) {
      errors.cardholderName = 'Enter the cardholder name printed on the card.';
    }

    const expMatch = String(cardExpiry || '').trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!expMatch) {
      errors.cardExpiry = 'Enter a valid expiration date (MM/YY).';
    } else {
      const expMonth = Number(expMatch[1]);
      const expYear = 2000 + Number(expMatch[2]);
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      if (expYear < curYear || (expYear === curYear && expMonth < curMonth)) {
        errors.cardExpiry = 'Card has expired. Use a valid future date.';
      }
    }
  }

  const cvvDigits = String(cardCvv || '').replace(/\D/g, '');
  if (cvvDigits.length !== expectedCvvLen) {
    errors.cardCvv = `Enter a valid ${expectedCvvLen}-digit ${detectedBrand === 'American Express' ? 'CID/CVV' : 'CVV'}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    digits,
    detectedBrand,
  };
}

export function validateGcashPayment({
  gcashNumber = '',
  gcashAccountName = '',
  gcashEmail = '',
  usingSavedGcash = false,
} = {}) {
  const errors = {};
  let digits = String(gcashNumber || '').replace(/\D/g, '');
  if (digits.startsWith('63')) digits = `0${digits.slice(2)}`;

  if (!usingSavedGcash) {
    if (!/^09\d{9}$/.test(digits)) {
      errors.gcashNumber = 'Enter a valid 11-digit PH mobile number (e.g. 0917 123 4567).';
    }
    if (String(gcashAccountName || '').trim().length < 2) {
      errors.gcashAccountName = 'Enter the registered GCash account name.';
    }
  }

  if (String(gcashEmail || '').trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(gcashEmail).trim())) {
    errors.gcashEmail = 'Enter a valid email address for receipt delivery.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedNumber: digits,
  };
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
