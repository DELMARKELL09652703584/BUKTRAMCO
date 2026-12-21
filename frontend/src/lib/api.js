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

// Authenticated offline buffer seal so buffered GPS/stage payloads are never written in plain JSON.
function offlineKeySeed() {
  const token = getStoredToken();
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const { sub } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    if (!sub) return null;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'buktramco';
    return { sub, secret: `buktramco-buf:${sub}:${origin}:${token.slice(-12)}` };
  } catch {
    return null;
  }
}

function bufferMaskTag(str, secret) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < secret.length; i += 1) {
    h ^= secret.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function sealOfflineBuffer(items, secret) {
  const json = JSON.stringify(items);
  const bytes = new TextEncoder().encode(json);
  const keyBytes = new TextEncoder().encode(secret);
  const cipher = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    cipher[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
  }
  let bin = '';
  for (const b of cipher) bin += String.fromCharCode(b);
  const encoded = btoa(bin);
  const tag = bufferMaskTag(encoded, secret);
  return `enc:local:v1:${tag}:${encoded}`;
}

function openOfflineBuffer(raw, secret) {
  if (!raw) return [];
  if (raw.startsWith('enc:local:v1:')) {
    const parts = raw.split(':');
    const tag = parts[3];
    const encoded = parts.slice(4).join(':');
    if (!encoded || bufferMaskTag(encoded, secret) !== tag) return [];
    const bin = atob(encoded);
    const keyBytes = new TextEncoder().encode(secret);
    const plain = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      plain[i] = bin.charCodeAt(i) ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
    }
    return JSON.parse(new TextDecoder().decode(plain));
  }
  return JSON.parse(raw);
}

export function getOfflineQueue() {
  try {
    const seed = offlineKeySeed();
    if (!seed) return [];
    const raw = sessionStorage.getItem(`${OFFLINE_QUEUE_KEY}:${seed.sub}`);
    return raw ? openOfflineBuffer(raw, seed.secret) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(items) {
  try {
    const seed = offlineKeySeed();
    if (!seed) return;
    const key = `${OFFLINE_QUEUE_KEY}:${seed.sub}`;
    if (!items || !items.length) {
      sessionStorage.removeItem(key);
      return;
    }
    sessionStorage.setItem(key, sealOfflineBuffer(items, seed.secret));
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
