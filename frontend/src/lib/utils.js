import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function getAppSurface() {
  if (typeof __APP_SURFACE__ !== 'undefined') return __APP_SURFACE__;
  if (typeof window !== 'undefined') {
    if (window.location.port === '5174') return 'mobile';
    if (window.location.port === '5177' || window.location.hostname.includes('buktramco-driver')) return 'driver';
    if (window.location.port === '5175') return 'super-admin';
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
  { name: 'Valencia City Plaza', municipality: 'Valencia City', x: 62, y: 48, kmMarker: 0 },
  { name: 'Valencia Public Market', municipality: 'Valencia City', x: 66, y: 52, kmMarker: 2 },
  { name: 'Valencia Charging Hub', municipality: 'Valencia City', x: 70, y: 55, kmMarker: 3 },
  { name: 'Lumbo', municipality: 'Valencia City', x: 60, y: 58, kmMarker: 4 },
  { name: 'San Carlos', municipality: 'Valencia City', x: 72, y: 44, kmMarker: 9 },
  { name: 'Aglayan', municipality: 'Malaybalay City', x: 52, y: 35, kmMarker: 14 },
  { name: 'Casisang', municipality: 'Malaybalay City', x: 35, y: 22, kmMarker: 21 },
  { name: 'Malaybalay Terminal', municipality: 'Malaybalay City', x: 44, y: 28, kmMarker: 23 },
  { name: 'Malaybalay Public Market', municipality: 'Malaybalay City', x: 42, y: 25, kmMarker: 24 },
  { name: 'Sumpong', municipality: 'Malaybalay City', x: 34, y: 18, kmMarker: 27 },
];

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
    operational: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    busy: 'bg-amber-100 text-amber-800 ring-amber-200',
    pilot_active: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    planned_authority_pending: 'bg-slate-100 text-slate-700 ring-slate-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
}

export function statusLabel(status) {
  if (status === 'pilot_active') return 'Pilot active';
  if (status === 'planned_authority_pending') return 'Authority pending';
  if (status === 'driver-en-route') return 'Driver En Route';
  if (status === 'in-progress') return 'In Progress';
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
