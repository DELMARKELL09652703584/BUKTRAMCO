const TOKEN_KEY = 'buktramco_auth_token';
const OFFLINE_QUEUE_KEY = 'buktramco_offline_queue';

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

// The subject only partitions this browser's queue. The API checks ownership on every replay.
function queueKey() {
  const payload = getStoredToken().split('.')[1];
  if (!payload) return null;
  const { sub } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  return sub ? OFFLINE_QUEUE_KEY + ':' + sub : null;
}

export function getOfflineQueue() {
  try {
    const key = queueKey();
    const raw = key && sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(items) {
  try {
    const key = queueKey();
    if (key) sessionStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function enqueueOfflineAction(action) {
  const queue = getOfflineQueue();
  const next = [...queue, { ...action, queuedAt: new Date().toISOString() }];
  saveOfflineQueue(next);
  return next;
}

export function getApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_HOST || '').trim();
  if (!raw) return '';
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (import.meta.env.PROD && !normalized.startsWith('https://')) throw new Error('HTTPS is required for the API.');
  return normalized.replace(/\/+$/, '');
}

export function getWsBaseUrl() {
  const apiBase = getApiBaseUrl();
  if (apiBase) {
    return apiBase.replace(/^http/i, 'ws');
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}`;
  }
  return '';
}

export async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const activeToken = token ?? getStoredToken();
  const target = /^https?:\/\//i.test(path) ? path : `${getApiBaseUrl()}${path}`;
  const res = await fetch(target, {
    method,
    signal: AbortSignal.timeout(30000),
    headers: {
      'Content-Type': 'application/json',
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
