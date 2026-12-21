const TOKEN_KEY = 'buktramco_auth_token';
const REFRESH_TOKEN_KEY = 'buktramco_refresh_token';
const OFFLINE_QUEUE_KEY = 'buktramco_offline_queue';

let inFlightRefresh = null;

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredRefreshToken() {
  try {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredRefreshToken(refreshToken) {
  try {
    if (refreshToken) sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    else sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getOfflineQueue() {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(items) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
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

async function refreshAccessToken() {
  if (inFlightRefresh) return inFlightRefresh;
  inFlightRefresh = (async () => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) return null;
    try {
      const target = `${getApiBaseUrl()}/api/v1/auth/refresh`;
      const res = await fetch(target, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        setStoredToken('');
        return null;
      }
      const data = await res.json();
      if (data?.token) {
        setStoredToken(data.token);
        if (data.refreshToken) setStoredRefreshToken(data.refreshToken);
        return data.token;
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();
  return inFlightRefresh;
}

export interface ApiRequestOptions {
  method?: string;
  token?: string;
  body?: unknown;
  retryOn401?: boolean;
}

export interface ApiError extends Error {
  status?: number;
  data?: any;
}

export async function apiRequest(path: string, { method = 'GET', token, body, retryOn401 = true }: ApiRequestOptions = {}): Promise<any> {
  const activeToken = token ?? getStoredToken();
  const target = /^https?:\/\//i.test(path) ? path : `${getApiBaseUrl()}${path}`;
  const res = await fetch(target, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (res.status === 401 && retryOn401 && activeToken && token === undefined) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return apiRequest(path, { method, token: nextToken, body, retryOn401: false });
    }
  }

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    const err: ApiError = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function issueWsTicket() {
  const res = await apiRequest('/api/v1/auth/ws-ticket', { method: 'POST' });
  return res?.ticket || '';
}

export async function revokeCurrentSession() {
  const accessToken = getStoredToken();
  const refreshToken = getStoredRefreshToken();
  setStoredToken('');
  if (!accessToken) return;
  try {
    await apiRequest('/api/v1/auth/logout', {
      method: 'POST',
      token: accessToken,
      body: { refreshToken: refreshToken || undefined },
      retryOn401: false,
    });
  } catch {
    // Ignore network errors during logout
  }
}
