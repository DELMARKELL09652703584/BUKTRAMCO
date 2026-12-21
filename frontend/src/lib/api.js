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
    if (token !== getStoredToken()) sessionStorage.removeItem(OFFLINE_QUEUE_KEY);
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

// Offline data is scoped to the current tab and signed-in session. Web Crypto
// authenticates the buffer. The server still checks every replayed action.
let queueTask = Promise.resolve();
const encoder = new TextEncoder();

async function sessionKey(token) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode('buktramco-offline-v2:' + token));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function readQueue(token) {
  const raw = sessionStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!token || !raw) return [];
  const { iv, data } = JSON.parse(raw);
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Uint8Array.from(iv) }, await sessionKey(token), bytes);
  const items = JSON.parse(new TextDecoder().decode(clear));
  if (!Array.isArray(items)) throw new Error('Invalid offline data.');
  return items;
}

async function encodeQueue(items, token) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await sessionKey(token), encoder.encode(JSON.stringify(items)));
  let binary = '';
  for (const byte of new Uint8Array(cipher)) binary += String.fromCharCode(byte);
  return JSON.stringify({ iv: [...iv], data: btoa(binary) });
}

// Serialize reads and edits so a late sync never erases newer offline actions.
export function accessOfflineQueue(edit, token = getStoredToken(), replacement = token) {
  const operation = queueTask.then(async () => {
    if (!token || token !== getStoredToken()) {
      if (edit || replacement !== token) throw new Error('Session changed. Sign in again.');
      return [];
    }
    const items = await readQueue(token);
    const next = edit ? edit(items) : items;
    if (next.length > 250) throw new Error('Offline queue full. Reconnect to sync first.');
    const write = edit || replacement !== token;
    const data = write && next.length ? await encodeQueue(next, replacement) : null;
    if (token !== getStoredToken()) throw new Error('Session changed. Sign in again.');
    if (replacement !== token) setStoredToken(replacement);
    if (write && data) sessionStorage.setItem(OFFLINE_QUEUE_KEY, data);
    else if (write) sessionStorage.removeItem(OFFLINE_QUEUE_KEY);
    return next;
  });
  queueTask = operation.catch(() => {});
  return operation;
}

export function enqueueOfflineAction(action) {
  return accessOfflineQueue(queue => [...queue, { ...action, queuedAt: new Date().toISOString() }]);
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
