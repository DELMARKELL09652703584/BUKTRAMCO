import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  apiRequest, enqueueOfflineAction, accessOfflineQueue, getStoredToken, getWsBaseUrl, setStoredToken,
} from '@/lib/api.js';
import { workspaceForRole } from '@/app/permissions.js';
import { isSoundAlertsEnabled, playNotificationChime, sendBrowserNotification, setSoundAlertsEnabled } from '@/lib/alerts.js';
import { applyPwaUpdate, getAppBuildId, registerPwaUpdates } from '@/lib/pwaUpdate.js';
import { getAppSurface } from '@/lib/utils.js';

const AppCtx = createContext(null);
// Keep the public hook and its single context instance together for all portals.
// oxlint-disable-next-line react/only-export-components
export function useApp() { return useContext(AppCtx); }

const SURFACE_WORKSPACES = {
  admin: ['admin-client', 'dispatch'],
  dispatch: ['dispatch'],
  mobile: ['user', 'driver'],
};

const PATH_ROLE_MAP = {
  'super-admin': 'super_admin',
  'cooperative-admin': 'cooperative_admin',
  'executive-board': 'executive_management',
  'operations-manager': 'operations_manager',
  finance: 'finance',
  dispatch: 'dispatch',
  fleet: 'fleet_officer',
  'fleet-management': 'fleet_officer',
  support: 'customer_support',
  'customer-support': 'customer_support',
};

const ROLE_PATH_MAP = {
  super_admin: '/super-admin',
  cooperative_admin: '/cooperative-admin',
  executive_management: '/executive-board',
  operations_manager: '/operations-manager',
  finance: '/finance',
  dispatch: '/dispatch',
  fleet_officer: '/fleet-management',
  customer_support: '/customer-support',
};

function requestedRoleFromLocation() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryRole = params.get('role');
  if (queryRole && ROLE_PATH_MAP[queryRole]) return queryRole;
  const slug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  return PATH_ROLE_MAP[slug] || null;
}

function initialWorkspaceForSurface(surface) {
  const path = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';
  if (surface === 'mobile') {
    if (path.includes('driver')) return 'driver';
    return 'user';
  }
  if (surface === 'dispatch') return 'dispatch';
  if (requestedRoleFromLocation() === 'dispatch') return 'dispatch';
  return 'admin-client';
}

function pathForWorkspace(targetWorkspace) {
  if (targetWorkspace === 'dispatch') return '/dispatch';
  if (targetWorkspace === 'admin-client') return '/admin';
  if (targetWorkspace === 'driver') return '/driver';
  return '/passenger';
}

const PORTAL_AUTH_KEYS = {
  user: 'buktramco_passenger_authed',
  driver: 'buktramco_driver_authed',
  'admin-client': 'buktramco_admin_authed',
  dispatch: 'buktramco_dispatch_authed',
};

function hasPortalAuthFlag(portalWorkspace) {
  const key = PORTAL_AUTH_KEYS[portalWorkspace];
  if (!key) return false;
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function persistPortalAuthFlag(portalWorkspace, enabled) {
  const key = PORTAL_AUTH_KEYS[portalWorkspace];
  if (!key) return;
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (enabled) sessionStorage.setItem(key, '1');
    else sessionStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

const STRICT_AUTH_KEY = 'buktramco_strict_auth';

function hasStrictAuthFlag() {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(STRICT_AUTH_KEY) === '1';
  } catch {
    return false;
  }
}

function persistStrictAuthFlag(enabled) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (enabled) sessionStorage.setItem(STRICT_AUTH_KEY, '1');
    else sessionStorage.removeItem(STRICT_AUTH_KEY);
  } catch {
    // ignore storage errors
  }
}

export function AppProvider({ children }) {
  const appSurface = getAppSurface();
  const [workspace, setWorkspaceState] = useState(() => initialWorkspaceForSurface(appSurface));
  const [adminProfile, setAdminProfileState] = useState('super_admin');
  const [strictAuthMode, setStrictAuthMode] = useState(hasStrictAuthFlag);
  const [allowDemoSwitch, setAllowDemoSwitch] = useState(false);
  const [otpProviderConfigured, setOtpProviderConfigured] = useState(false);
  const [passengerAuthenticated, setPassengerAuthenticated] = useState(() => hasPortalAuthFlag('user'));
  const [driverAuthenticated, setDriverAuthenticated] = useState(() => hasPortalAuthFlag('driver'));
  const [webPortalAuthenticated, setWebPortalAuthenticated] = useState(
    () => hasPortalAuthFlag('admin-client') || hasPortalAuthFlag('dispatch'),
  );
  const [soundAlertsEnabled, setSoundAlertsState] = useState(isSoundAlertsEnabled);
  const [currentUser, setCurrentUser] = useState(null);
  const [storageMode, setStorageMode] = useState('local-json');
  const [wsConnected, setWsConnected] = useState(false);
  const [wsStats, setWsStats] = useState({ enabled: true, connectedClients: 0 });
  const [cacheStats, setCacheStats] = useState({ mode: 'in-memory-ttl-cache', redisConfigured: false, activeKeys: 0 });
  const [integrations, setIntegrations] = useState({
    supabaseConfigured: false,
    emailOtpConfigured: false,
    smsOtpConfigured: false,
    requireRegistrationOtp: false,
    paymongoWebhookConfigured: false,
    mayaWebhookConfigured: false,
    fcmConfigured: false,
    keepAlivePath: '/api/health',
  });
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(true);

  const [fleet, setFleet] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingSchedules, setBookingSchedules] = useState([]);
  const [driverAssignments, setDriverAssignments] = useState([]);
  const [bookingResponses, setBookingResponses] = useState([]);
  const [bookingStatusHistory, setBookingStatusHistory] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [remittances, setRemittances] = useState([]);
  const [serviceAreas, setServiceAreas] = useState([]);
  const [discountPolicies, setDiscountPolicies] = useState([]);
  const [chargingStations, setChargingStations] = useState([]);
  const [chargingSessions, setChargingSessions] = useState([]);
  const [downtimeRecords, setDowntimeRecords] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [chargingExpenses, setChargingExpenses] = useState([]);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [savedCards, setSavedCards] = useState([]);
  const [licensing, setLicensing] = useState(null);
  const [gpsLogs, setGpsLogs] = useState([]);
  const [rangePolicy, setRangePolicyState] = useState({ pickupEstimateKm: 2, chargingAccessKm: 10, reserveKm: 10, lowBatteryThresholdPct: 25 });
  const [governance, setGovernance] = useState({ phase1CashEnabled: true, phase1QrPhEnabled: true, phase2Provider: 'none', phase2Approved: false, ltfrbRegionXConfirmed: false, manualDispatchFallback: false, ra10173DpoContact: 'dpo@buktramco.example.ph' });
  const [notifications, setNotifications] = useState([]);
  const [activity, setActivity] = useState([]);
  const [pilotMetrics, setPilotMetrics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [users, setUsers] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});
  const [stats, setStats] = useState({ activeFleet: 0, totalFleet: 8, available: 0, activeBookings: 0, completedCount: 0, recordedFares: 0, needsAttention: 0 });
  const [activeTripId, setActiveTripId] = useState(null);

  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const pwaUpdaterRef = useRef(null);
  const wsRef = useRef(null);
  const currentUserRef = useRef(null);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const isOffline = simulatedOffline || browserOffline;

  const pushToast = useCallback((text, tone = 'default') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, text, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);
  const pushToastRef = useRef(pushToast);
  useEffect(() => {
    pushToastRef.current = pushToast;
  }, [pushToast]);

  const toggleSoundAlerts = useCallback((enabled) => {
    setSoundAlertsEnabled(enabled);
    setSoundAlertsState(enabled);
    if (enabled) playNotificationChime('status');
  }, []);

  const applyBootstrap = useCallback((data) => {
    setApiConnected(true);
    setStorageMode(data.storageMode || 'local-json');
    if (data.wsStats) setWsStats(data.wsStats);
    if (data.cacheStats) setCacheStats(data.cacheStats);
    if (data.integrations) setIntegrations(data.integrations);
    if (data.user) setCurrentUser(data.user);
    setFleet(data.fleet || []);
    setDrivers(data.drivers || []);
    setBookings(data.bookings || []);
    setBookingSchedules(data.bookingSchedules || []);
    setDriverAssignments(data.driverAssignments || []);
    setBookingResponses(data.bookingResponses || []);
    setBookingStatusHistory(data.bookingStatusHistory || []);
    setLedger(data.ledger || []);
    setRemittances(data.remittances || []);
    setServiceAreas(data.serviceAreas || []);
    setDiscountPolicies(data.discountPolicies || []);
    setChargingStations(data.chargingStations || []);
    setChargingSessions(data.chargingSessions || []);
    setDowntimeRecords(data.downtimeRecords || []);
    setSupportTickets(data.supportTickets || []);
    setRefunds(data.refunds || []);
    setChargingExpenses(data.chargingExpenses || []);
    setSavedPlaces(data.savedPlaces || []);
    setSavedCards(data.savedCards || []);
    if (data.licensing !== undefined) setLicensing(data.licensing);
    setGpsLogs(data.gpsLogs || []);
    if (data.rangePolicy) setRangePolicyState(data.rangePolicy);
    if (data.governance) setGovernance(data.governance);
    setNotifications(data.notifications || []);
    setActivity(data.activity || []);
    setPilotMetrics(data.pilotMetrics || null);
    setAuditLogs(data.auditLogs || []);
    setOrganizations(data.organizations || []);
    setUsers(data.users || []);
    if (data.rolePermissions) setRolePermissions(data.rolePermissions);
    if (data.stats) setStats(data.stats);
  }, []);

  const latestRefresh = useRef(0);
  const refreshBootstrap = useCallback(async (tokenOverride) => {
    const requestId = ++latestRefresh.current;
    const token = tokenOverride ?? getStoredToken();
    try {
      const data = await apiRequest('/api/bootstrap', { token });
      if (token !== getStoredToken() || requestId !== latestRefresh.current) return null;
      applyBootstrap(data);
      return data;
    } catch (err) {
      if (token !== getStoredToken() || requestId !== latestRefresh.current) return null;
      if (err.status === 401) {
        setStoredToken('');
        applyBootstrap({});
        setCurrentUser(null);
        setPassengerAuthenticated(false);
        setDriverAuthenticated(false);
        setWebPortalAuthenticated(false);
        Object.keys(PORTAL_AUTH_KEYS).forEach(k => persistPortalAuthFlag(k, false));
        persistStrictAuthFlag(false);
        return null;
      }
      setApiConnected(false);
      throw err;
    }
  }, [applyBootstrap]);

  useEffect(() => {
    let active = true;
    async function clearToLoginGate(startWs) {
      persistPortalAuthFlag('user', false);
      persistPortalAuthFlag('driver', false);
      persistPortalAuthFlag(startWs, false);
      setPassengerAuthenticated(false);
      setDriverAuthenticated(false);
      setWebPortalAuthenticated(false);
      setStoredToken('');
      setCurrentUser(null);
      setWorkspaceState(startWs);
      try {
        const health = await apiRequest('/api/health', { token: '' });
        if (active && health?.storageMode) setStorageMode(health.storageMode);
        if (active && health?.integrations) setIntegrations(health.integrations);
      } catch {
        // Keep login screen visible even while API wakes up
      }
    }

    async function init() {
      try {
        const startWs = initialWorkspaceForSurface(appSurface);
        const allowedSpaces = SURFACE_WORKSPACES[appSurface];

        try {
          const demoInfo = await apiRequest('/api/auth/demo-accounts', { token: '' });
          if (active && typeof demoInfo?.allowDemoSwitch === 'boolean') {
            setAllowDemoSwitch(demoInfo.allowDemoSwitch);
          }
          if (active && typeof demoInfo?.otpProviderConfigured === 'boolean') {
            setOtpProviderConfigured(demoInfo.otpProviderConfigured);
          }
          if (active && demoInfo?.integrations) {
            setIntegrations(demoInfo.integrations);
          }
        } catch {
          // Ignore if health/demo-accounts is waking up
        }

        const token = getStoredToken();
        const mobileAuthed = hasPortalAuthFlag('user') || hasPortalAuthFlag('driver');
        const webPortalKey = appSurface === 'dispatch' ? 'dispatch' : 'admin-client';
        const webAuthed = appSurface === 'admin'
          ? (hasPortalAuthFlag('admin-client') || hasPortalAuthFlag('dispatch'))
          : hasPortalAuthFlag('dispatch');

        if (appSurface === 'mobile' && (!mobileAuthed || !token)) {
          await clearToLoginGate(startWs);
          return;
        }
        if (appSurface !== 'mobile' && (!webAuthed || !token)) {
          await clearToLoginGate(webPortalKey);
          return;
        }

        const data = await apiRequest('/api/bootstrap', { token });
        if (active) {
          applyBootstrap(data);
          if (data.user?.role) {
            const ws = workspaceForRole(data.user.role);
            const urlRole = requestedRoleFromLocation();
            const isDispatchCapable = ['dispatch', 'operations_manager', 'management', 'cooperative_admin', 'super_admin'].includes(data.user.role);
            const isAdminPreviewable = ['cooperative_admin', 'super_admin'].includes(data.user.role);
            let resolvedCandidate = ws;
            if (appSurface === 'dispatch' && isDispatchCapable) {
              resolvedCandidate = 'dispatch';
            } else if (appSurface === 'admin' && isAdminPreviewable && urlRole === 'dispatch') {
              resolvedCandidate = 'dispatch';
            }
            let resolvedWs = startWs;
            if (appSurface === 'mobile') {
              if (allowedSpaces.includes(ws)) {
                resolvedWs = ws;
                setWorkspaceState(ws);
                const isDriver = ws === 'driver';
                persistPortalAuthFlag('driver', isDriver);
                persistPortalAuthFlag('user', !isDriver);
                setDriverAuthenticated(isDriver);
                setPassengerAuthenticated(!isDriver);
                if (isDriver) setStrictAuthMode(true);
              } else {
                await clearToLoginGate('user');
                return;
              }
            } else if (allowedSpaces.includes(resolvedCandidate)) {
              resolvedWs = resolvedCandidate;
              setWorkspaceState(resolvedCandidate);
              persistPortalAuthFlag(resolvedCandidate, true);
              setWebPortalAuthenticated(true);
            } else {
              await clearToLoginGate(webPortalKey);
              return;
            }
            const effectiveProfile = (appSurface === 'admin' && isAdminPreviewable && urlRole)
              ? urlRole
              : data.user.role;
            if (appSurface !== 'mobile' && typeof window !== 'undefined') {
              const targetPath = (appSurface === 'admin' && isAdminPreviewable && ROLE_PATH_MAP[effectiveProfile])
                ? ROLE_PATH_MAP[effectiveProfile]
                : pathForWorkspace(resolvedWs);
              if (window.location.pathname !== targetPath) {
                window.history.replaceState(null, '', targetPath);
              }
            }
            if (ROLE_PATH_MAP[effectiveProfile] || effectiveProfile === 'management') {
              setAdminProfileState(effectiveProfile);
            }
          }
        }
      } catch (err) {
        if (active) {
          setApiConnected(false);
          pushToast(`API unavailable: ${err.message}`, 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [appSurface, applyBootstrap, pushToast]);

  // Live WebSocket subscription (/ws) for authenticated real-time updates
  useEffect(() => {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined' || !currentUser?.id) return undefined;
    let closedByCleanup = false;
    let reconnectTimer = null;
    let refreshTimer;
    const resync = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!closedByCleanup) refreshBootstrap().catch(() => {});
      }, 150);
    };

    function connectWs() {
      if (closedByCleanup) return;
      const wsBase = getWsBaseUrl();
      if (!wsBase) return;
      const token = getStoredToken();
      const wsUrl = wsBase + '/ws';
      try {
        const socket = new WebSocket(wsUrl, ['buktramco', token]);
        wsRef.current = socket;
        socket.onopen = () => { setWsConnected(true); resync(); };
        socket.onclose = event => {
          setWsConnected(false);
          if (!closedByCleanup) {
            if (event.code === 1008) resync();
            reconnectTimer = window.setTimeout(connectWs, 3000);
          }
        };
        socket.onerror = () => setWsConnected(false);
        socket.onmessage = evt => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg?.event && msg.event !== 'ws.connected' && msg.event !== 'pong') {
              const actor = currentUserRef.current;
              const p = msg.payload || {};
              if (actor?.role === 'driver' && (msg.event === 'booking.created' || msg.event === 'booking.driver_selected')) {
                const isForMe = p.selectedDriverId === actor.driverId || p.driverId === actor.driverId;
                if (isForMe) {
                  playNotificationChime('booking');
                  sendBrowserNotification('New BUKTRAMCO Ride Request', 'Open Drive to review the request.', p.id);
                  pushToastRef.current?.('New ride request waiting for driver confirmation!');
                }
              } else if ((actor?.role === 'dispatch' || actor?.role === 'operations_manager' || actor?.role === 'cooperative_admin') && msg.event === 'booking.created') {
                playNotificationChime('booking');
                sendBrowserNotification('New Corridor Booking', `${p.pickup || ''} -> ${p.dropoff || ''}`, p.id);
              } else if ((actor?.role === 'customer_support' || actor?.role === 'operations_manager') && msg.event === 'support.created') {
                playNotificationChime('booking');
                sendBrowserNotification('New Support Request', `${p.id || ''}: ${p.subject || 'New ticket'}`, p.id);
                pushToastRef.current?.(`New support ticket ${p.id || ''}: ${p.subject || ''}`);
              } else if (['dispatch', 'operations_manager', 'cooperative_admin', 'customer_support'].includes(actor?.role) && msg.event === 'sos.alert') {
                playNotificationChime('booking');
                sendBrowserNotification('URGENT SOS EMERGENCY', p.message || 'Immediate assistance requested', p.id);
                pushToastRef.current?.(p.message || 'URGENT SOS Emergency alert triggered!', 'error');
              } else if (msg.event === 'announcement.created') {
                playNotificationChime('status');
                pushToastRef.current?.(`${p.title || 'Announcement'}: ${p.message || ''}`);
              } else if (actor?.role === 'passenger' && (msg.event === 'booking.accepted' || msg.event === 'booking.updated')) {
                if (!p.passengerUserId || p.passengerUserId === actor.id) {
                  playNotificationChime('status');
                  sendBrowserNotification('BUKTRAMCO Trip Update', `Trip ${p.id || ''} is now ${p.status || 'updated'}.`, p.id);
                }
              }
              resync();
            }
          } catch {
            // ignore non-json frames
          }
        };
      } catch {
        setWsConnected(false);
      }
    }

    connectWs();
    return () => {
      closedByCleanup = true;
      window.clearTimeout(refreshTimer);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [currentUser?.id, refreshBootstrap]);

  // Register PWA updates and check when installed app returns to foreground
  useEffect(() => {
    const controller = registerPwaUpdates(setUpdateAvailable);
    pwaUpdaterRef.current = controller;
    return () => {
      controller.cleanup();
      pwaUpdaterRef.current = null;
    };
  }, []);

  const applyAppUpdate = useCallback(() => {
    applyPwaUpdate().catch(() => window.location.reload());
  }, []);

  const checkAppUpdate = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const result = pwaUpdaterRef.current
        ? await pwaUpdaterRef.current.checkNow()
        : { hasUpdate: false, latestBuildId: getAppBuildId() };
      if (result.hasUpdate) {
        setUpdateAvailable(true);
        pushToast('New update found! Loading latest version...');
        window.setTimeout(() => {
          applyPwaUpdate().catch(() => window.location.reload());
        }, 350);
      } else {
        const buildTag = result.latestBuildId || getAppBuildId();
        pushToast(`App is up to date (Build ${buildTag}).`);
      }
      return result.hasUpdate;
    } finally {
      setCheckingUpdate(false);
    }
  }, [pushToast]);

  const syncing = useRef(null);
  const syncOfflineQueue = useCallback(async (forceOnline = false) => {
    const token = getStoredToken();
    if (!token || syncing.current === token || (isOffline && !forceOnline)) return;
    syncing.current = token;
    try {
      const queue = await accessOfflineQueue(null, token);
      if (!queue.length) return;
      const acknowledge = async ids => {
        const remaining = await accessOfflineQueue(items => items.filter(item => !ids.has(item.syncId)), token);
        if (token === getStoredToken()) setOfflineQueue(remaining);
      };
      for (const item of queue.filter(q => q.type === 'booking')) {
        if (token !== getStoredToken()) return;
        await apiRequest('/api/bookings', { token, method: 'POST', body: { ...item.payload, offlineBuffered: true } });
        await acknowledge(new Set([item.syncId]));
      }
      const actions = queue.filter(q => q.type !== 'booking');
      if (actions.length && token === getStoredToken()) {
        const { processed } = await apiRequest('/api/dispatch/sync-offline', { token, method: 'POST', body: { actions } });
        await acknowledge(new Set(processed.map(item => item.syncId)));
        if (processed.length !== actions.length) throw new Error('Some changes are still waiting to sync.');
      }
      if (token !== getStoredToken()) return;
      await refreshBootstrap(token);
      pushToast('Offline changes synced.');
    } catch (err) {
      if (token === getStoredToken()) pushToast(`Offline sync failed. ${err.message}`, 'error');
    } finally {
      if (syncing.current === token) syncing.current = null;
    }
  }, [isOffline, pushToast, refreshBootstrap]);

  useEffect(() => {
    const onOnline = () => {
      setBrowserOffline(false);
      syncOfflineQueue(true);
    };
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOfflineQueue]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const token = getStoredToken();
    accessOfflineQueue(null, token).then(queue => {
      if (token !== getStoredToken()) return;
      setOfflineQueue(queue);
      if (queue.length && !isOffline) syncOfflineQueue();
    }).catch(() => pushToast('Could not open your saved changes. Check your session.', 'error'));
  }, [currentUser?.id, isOffline, syncOfflineQueue, pushToast]);

  const handleSetSimulatedOffline = useCallback((nextValue) => {
    setSimulatedOffline(nextValue);
    if (!nextValue && !browserOffline) {
      syncOfflineQueue(true);
    }
  }, [browserOffline, syncOfflineQueue]);

  const switchWorkspace = useCallback(async (targetWorkspace) => {
    const allowedSpaces = SURFACE_WORKSPACES[appSurface];
    const safeWorkspace = allowedSpaces.includes(targetWorkspace) ? targetWorkspace : allowedSpaces[0];
    setWorkspaceState(safeWorkspace);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', pathForWorkspace(safeWorkspace));
    }
  }, [appSurface]);

  const switchAdminProfile = useCallback(async (nextProfile) => {
    setAdminProfileState(nextProfile);
    if (appSurface === 'admin' && typeof window !== 'undefined' && ROLE_PATH_MAP[nextProfile]) {
      window.history.replaceState(null, '', ROLE_PATH_MAP[nextProfile]);
    }
  }, [appSurface]);

  const switchDriverAccount = useCallback(async () => {
    pushToast('Sign out and sign in with the target driver credentials.', 'error');
  }, [pushToast]);

  const loginWithCredentials = useCallback(async (email, password, lockStrict = true, expectedWorkspaces = null) => {
    const res = await apiRequest('/api/auth/login', { method: 'POST', body: { email, password }, token: '' });
    const targetWorkspace = workspaceForRole(res.user.role);
    const urlRole = requestedRoleFromLocation();
    const isDispatchCapable = ['dispatch', 'operations_manager', 'management', 'cooperative_admin', 'super_admin'].includes(res.user.role);
    const isAdminPreviewable = ['cooperative_admin', 'super_admin'].includes(res.user.role);
    let effectiveWorkspace = targetWorkspace;
    if (appSurface === 'dispatch' && isDispatchCapable) {
      effectiveWorkspace = 'dispatch';
    } else if (appSurface === 'admin' && isAdminPreviewable && urlRole === 'dispatch') {
      effectiveWorkspace = 'dispatch';
    }
    const allowedTargets = Array.isArray(expectedWorkspaces)
      ? expectedWorkspaces
      : expectedWorkspaces
        ? [expectedWorkspaces]
        : null;
    if (allowedTargets && !allowedTargets.includes(effectiveWorkspace) && !allowedTargets.includes(targetWorkspace)) {
      throw new Error(`Account (${res.user.role.replace('_', ' ')}) should sign in on its dedicated web portal.`);
    }
    setStoredToken(res.token);
    setCurrentUser(res.user);
    setStrictAuthMode(lockStrict);
    persistStrictAuthFlag(lockStrict);
    if (res.user.role === 'passenger') {
      persistPortalAuthFlag('user', true);
      persistPortalAuthFlag('driver', false);
      setPassengerAuthenticated(true);
      setDriverAuthenticated(false);
    } else if (res.user.role === 'driver') {
      persistPortalAuthFlag('driver', true);
      persistPortalAuthFlag('user', false);
      setDriverAuthenticated(true);
      setPassengerAuthenticated(false);
    } else {
      persistPortalAuthFlag(effectiveWorkspace, true);
      setWebPortalAuthenticated(true);
    }
    setWorkspaceState(effectiveWorkspace);
    if (appSurface === 'mobile') window.history.replaceState(null, '', pathForWorkspace(effectiveWorkspace));
    const nextProfile = (appSurface === 'admin' && isAdminPreviewable && urlRole) ? urlRole : res.user.role;
    if (ROLE_PATH_MAP[nextProfile] || nextProfile === 'management') {
      setAdminProfileState(nextProfile);
    }
    if (appSurface === 'admin' && typeof window !== 'undefined' && ROLE_PATH_MAP[nextProfile]) {
      window.history.replaceState(null, '', ROLE_PATH_MAP[nextProfile]);
    }
    await refreshBootstrap(res.token);
    if (appSurface !== 'mobile') pushToast(`Signed in as ${res.user.fullName} (${res.user.role}).`);
    return res.user;
  }, [appSurface, pushToast, refreshBootstrap]);

  const loginDemoRole = useCallback(async (role, expectedWorkspace = null) => {
    const res = await apiRequest('/api/auth/demo-switch', { method: 'POST', body: { role }, token: '' });
    const targetWorkspace = workspaceForRole(res.user.role);
    if (expectedWorkspace && targetWorkspace !== expectedWorkspace) {
      throw new Error(`Role ${res.user.role} belongs to another portal.`);
    }
    setStoredToken(res.token);
    setCurrentUser(res.user);
    setStrictAuthMode(true);
    persistStrictAuthFlag(true);
    persistPortalAuthFlag(targetWorkspace, true);
    setWebPortalAuthenticated(true);
    setWorkspaceState(targetWorkspace);
    if (['super_admin', 'management', 'dispatch', 'finance'].includes(res.user.role)) {
      setAdminProfileState(res.user.role);
    }
    await refreshBootstrap(res.token);
    pushToast(`Signed in as ${res.user.fullName} (${res.user.role}).`);
    return res.user;
  }, [pushToast, refreshBootstrap]);

  const logoutWebPortal = useCallback(() => {
    persistPortalAuthFlag('admin-client', false);
    persistPortalAuthFlag('dispatch', false);
    persistStrictAuthFlag(false);
    setWebPortalAuthenticated(false);
    setStrictAuthMode(false);
    setStoredToken('');
    setCurrentUser(null);
    pushToast('Signed out of portal session.');
  }, [pushToast]);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const token = getStoredToken();
    const res = await apiRequest('/api/auth/change-password', {
      token,
      method: 'POST',
      body: { currentPassword, newPassword },
    });
    if (res.token) await accessOfflineQueue(null, token, res.token);
    pushToast(res?.message || 'Password updated successfully.');
    return res;
  }, [pushToast]);

  const requestPasswordReset = useCallback(async (email) => {
    return apiRequest('/api/auth/forgot-password/request', {
      method: 'POST',
      body: { email },
      token: '',
    });
  }, []);

  const resetPasswordWithCode = useCallback(async ({ email, code, newPassword }) => {
    return apiRequest('/api/auth/forgot-password/reset', {
      method: 'POST',
      body: { email, code, newPassword },
      token: '',
    });
  }, []);

  const requestRegistrationOtp = useCallback(async ({ email, phone }) => {
    return apiRequest('/api/auth/register/request-otp', {
      method: 'POST',
      body: { email, phone },
      token: '',
    });
  }, []);

  const registerPassenger = useCallback(async ({ fullName, email, password, phone, ra10173Consent, otpCode }) => {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { fullName, email, password, phone, ra10173Consent, otpCode },
      token: '',
    });
    setStoredToken(res.token);
    setCurrentUser(res.user);
    setStrictAuthMode(true);
    persistStrictAuthFlag(true);
    persistPortalAuthFlag('user', true);
    persistPortalAuthFlag('driver', false);
    setPassengerAuthenticated(true);
    setDriverAuthenticated(false);
    setWorkspaceState('user');
    await refreshBootstrap(res.token);
    pushToast(`Passenger account created for ${res.user.fullName}.`);
    return res.user;
  }, [pushToast, refreshBootstrap]);

  const logoutPortal = useCallback((_portalWorkspace, label) => {
    if (offlineQueue.length && !window.confirm('Signing out removes unsent changes. Sign out anyway?')) return;
    persistPortalAuthFlag('user', false);
    persistPortalAuthFlag('driver', false);
    persistStrictAuthFlag(false);
    setPassengerAuthenticated(false);
    setDriverAuthenticated(false);
    setStrictAuthMode(false);
    setStoredToken('');
    applyBootstrap({});
    setOfflineQueue([]);
    setCurrentUser(null);
    setWorkspaceState(_portalWorkspace);
    window.history.replaceState(null, '', pathForWorkspace(_portalWorkspace));
    pushToast(`Signed out of ${label} account.`);
  }, [applyBootstrap, pushToast, offlineQueue.length]);

  const logoutPassenger = useCallback(() => logoutPortal('user', 'passenger'), [logoutPortal]);
  const logoutDriver = useCallback(() => logoutPortal('driver', 'driver'), [logoutPortal]);

  const updateProfile = useCallback(async (payload) => {
    try {
      const token = getStoredToken();
      const res = await apiRequest('/api/auth/profile', { token, method: 'PATCH', body: payload });
      await accessOfflineQueue(null, token, res.token);
      setCurrentUser(res.user);
      await refreshBootstrap(res.token);
      pushToast('Profile updated.');
      return res.user;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const createBooking = useCallback(async (payload) => {
    const syncId = `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      if (isOffline) {
        const next = await enqueueOfflineAction({ syncId, type: 'booking', payload: { ...payload, clientSyncId: syncId } });
        setOfflineQueue(next);
        pushToast('Offline mode: booking queued locally and will auto-sync when online.');
        return null;
      }
      const res = await apiRequest('/api/bookings', { method: 'POST', body: { ...payload, clientSyncId: syncId } });
      await refreshBootstrap();
      setActiveTripId(res.booking.id);
      pushToast(res.booking.driver
        ? `Request ${res.booking.id} sent to ${res.booking.driver} (Pending driver acceptance).`
        : `Booking ${res.booking.id} created.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [isOffline, pushToast, refreshBootstrap]);

  const fetchEligibleDrivers = useCallback(async ({ pickup, dropoff, scheduledAt }) => {
    try {
      const params = new URLSearchParams({
        pickup: pickup || 'Valencia City Plaza',
        dropoff: dropoff || 'Malaybalay Public Market',
        ...(scheduledAt ? { scheduledAt } : {}),
      });
      return await apiRequest(`/api/bookings/eligible-drivers?${params.toString()}`);
    } catch (err) {
      return { drivers: [], error: err.message || 'Could not check availability.' };
    }
  }, []);

  const selectBookingDriver = useCallback(async (bookingId, driverId) => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/select-driver`, { method: 'POST', body: { driverId } });
      await refreshBootstrap();
      pushToast(`Booking ${bookingId} sent to ${res.booking.driver} (Pending acceptance).`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const cancelBooking = useCallback(async (bookingId, reason = 'Cancelled by user') => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST', body: { reason } });
      await refreshBootstrap();
      pushToast(`Booking ${bookingId} cancelled.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const createStreetHail = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/bookings/street-hail', { method: 'POST', body: payload });
      await refreshBootstrap();
      setActiveTripId(res.booking.id);
      pushToast(`Street-hail trip ${res.booking.id} started on ${res.booking.unit}.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const assignBooking = useCallback(async (bookingId, unitId, options = {}) => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/assign`, {
        method: 'POST',
        body: { unitId, ...options },
      });
      await refreshBootstrap();
      setActiveTripId(res.booking.id);
      pushToast(`${bookingId} assigned to ${unitId} (${res.booking.driver}).`);
      return res;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const autoMatchBooking = useCallback(async (bookingId) => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/auto-match`, { method: 'POST' });
      await refreshBootstrap();
      setActiveTripId(res.booking.id);
      pushToast(`Auto-matched ${bookingId} to nearest eligible ${res.unit.id} (${res.pickupDistanceKm} km away).`);
      return res;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const acceptTrip = useCallback(async (bookingId) => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/accept`, { method: 'POST' });
      await refreshBootstrap();
      pushToast(`${bookingId} accepted.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const declineTrip = useCallback(async (bookingId, reason = 'Driver unavailable') => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/decline`, { method: 'POST', body: { reason } });
      await refreshBootstrap();
      pushToast(`${bookingId} declined. Passenger and Admin notified.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const expireBookingOffer = useCallback(async (bookingId) => {
    try {
      const res = await apiRequest(`/api/bookings/${bookingId}/timeout`, { method: 'POST' });
      await refreshBootstrap();
      pushToast(`${bookingId} offer marked timed out and returned to Dispatch queue.`);
      return res.booking;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const advanceTrip = useCallback(async (bookingId, stage, details = {}) => {
    const syncId = `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      if (isOffline && (stage === 'arrived' || stage === 'in-progress')) {
        const next = await enqueueOfflineAction({ syncId, type: 'stage', bookingId, stage, timestamp: new Date().toISOString() });
        setOfflineQueue(next);
        setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, stage, status: stage, offlineBuffered: true } : b));
        pushToast(`Offline buffered: ${bookingId} → ${stage} queued for sync.`);
        return null;
      }
      const res = await apiRequest(`/api/bookings/${bookingId}/stage`, {
        method: 'POST',
        body: { stage, clientSyncId: syncId, ...details },
      });
      await refreshBootstrap();
      if (stage === 'completed') {
        pushToast(`Trip ${bookingId} recorded (₱${res.booking.fare} via ${res.booking.payment}).`);
      } else {
        pushToast(`${bookingId} updated to ${stage}.`);
      }
      return res;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [isOffline, pushToast, refreshBootstrap]);

  const submitFeedback = useCallback(async (bookingId, rating, comment) => {
    try {
      await apiRequest(`/api/bookings/${bookingId}/feedback`, { method: 'POST', body: { rating, comment } });
      await refreshBootstrap();
      pushToast(`Thanks! Rated ${bookingId} ${rating}/5.`);
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const setRangePolicy = useCallback(async (patch) => {
    try {
      await apiRequest('/api/dispatch/range-policy', { method: 'PUT', body: patch });
      await refreshBootstrap();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const updateDriverAvailability = useCallback(async (driverId, online) => {
    try {
      await apiRequest(`/api/drivers/${driverId}/availability`, { method: 'PATCH', body: { online } });
      await refreshBootstrap();
      pushToast(`Driver status updated to ${online ? 'Online' : 'Offline'}.`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const createDriver = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/drivers', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(
        res.account
          ? `Driver ${res.driver.name} added with login ${res.account.email}.`
          : `Driver ${res.driver.name} added.`,
      );
      return res.driver;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const provisionDriverAccount = useCallback(async (driverId, payload) => {
    try {
      const res = await apiRequest(`/api/drivers/${driverId}/account`, { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Driver login saved (${res.account.email}).`);
      return res.account;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const updateDriver = useCallback(async (driverId, payload) => {
    try {
      await apiRequest(`/api/drivers/${driverId}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('Driver profile updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const updateVehicleTelemetry = useCallback(async (vehicleId, payload) => {
    const syncId = `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      if (isOffline) {
        const next = await enqueueOfflineAction({ syncId, type: 'telemetry', vehicleId, ...payload });
        setOfflineQueue(next);
        setFleet(prev => prev.map(v => v.id === vehicleId && payload.battery !== undefined
          ? { ...v, battery: payload.battery, rangeKm: Math.round(payload.battery * 2.3) }
          : v));
        pushToast(`Offline buffered: ${vehicleId} telemetry queued.`);
        return true;
      }
      await apiRequest(`/api/fleet/${vehicleId}/telemetry`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [isOffline, pushToast, refreshBootstrap]);

  const createVehicle = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/fleet', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Vehicle ${res.vehicle.id} registered.`);
      return res.vehicle;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const updateVehicle = useCallback(async (vehicleId, payload) => {
    try {
      await apiRequest(`/api/fleet/${vehicleId}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast(`Vehicle ${vehicleId} updated.`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const startChargingSession = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/charging/sessions', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`${payload.vehicleId} charging session started.`);
      return res.session;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const completeChargingSession = useCallback(async (sessionId, payload) => {
    try {
      await apiRequest(`/api/charging/sessions/${sessionId}/complete`, { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast('Charging session saved.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const logDowntime = useCallback(async (payload) => {
    try {
      await apiRequest('/api/charging/downtime', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Downtime recorded for ${payload.vehicleId}.`);
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const resolveDowntime = useCallback(async (downtimeId) => {
    try {
      await apiRequest(`/api/charging/downtime/${downtimeId}/resolve`, { method: 'POST' });
      await refreshBootstrap();
      pushToast('Downtime record resolved.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const reconcileTransaction = useCallback(async (txId, receiptRef) => {
    try {
      await apiRequest(`/api/payments/${txId}/reconcile`, { method: 'POST', body: { receiptRef } });
      await refreshBootstrap();
      pushToast(`${txId} verified and reconciled.`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const submitRemittance = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/remittances', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Remittance ${res.remittance.id} submitted to Finance.`);
      return res.remittance;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const verifyRemittance = useCallback(async (remId, status = 'verified') => {
    try {
      await apiRequest(`/api/remittances/${remId}/verify`, { method: 'POST', body: { status } });
      await refreshBootstrap();
      pushToast(`Remittance ${remId} marked ${status}.`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const updateServiceArea = useCallback(async (areaId, payload) => {
    try {
      await apiRequest(`/api/admin/service-areas/${areaId}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('Service area tariff/authority updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const createDiscountPolicy = useCallback(async (payload) => {
    try {
      await apiRequest('/api/admin/discounts', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast('Discount policy added.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const updateDiscountPolicy = useCallback(async (id, payload) => {
    try {
      await apiRequest(`/api/admin/discounts/${id}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('Discount policy updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const createUser = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/admin/users', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Account created for ${res.user.fullName} (${res.user.role}).`);
      return res.user;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const updateUser = useCallback(async (id, payload) => {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('User account updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const deleteUser = useCallback(async (id) => {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
      await refreshBootstrap();
      pushToast('User account removed.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const clearAuditLogs = useCallback(async () => {
    try {
      await apiRequest('/api/admin/audit-logs', { method: 'DELETE' });
      await refreshBootstrap();
      pushToast('Audit trail logs cleared.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const updateGovernance = useCallback(async (payload) => {
    try {
      await apiRequest('/api/admin/governance', { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('Governance & compliance settings updated.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const createOrganization = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/admin/organizations', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Organization ${res.organization.name} added.`);
      return res.organization;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      await refreshBootstrap();
    } catch (err) {
      pushToast(err.message || 'Could not update notifications.', 'error');
    }
  }, [refreshBootstrap, pushToast]);

  const exportBackup = useCallback(async () => {
    try {
      const snapshot = await apiRequest('/api/admin/backup');
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `buktramco-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushToast(`Backup exported (SHA-256: ${snapshot.checksumSha256.slice(0, 12)}…).`);
      return snapshot;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast]);

  const restoreBackup = useCallback(async (snapshotJson) => {
    try {
      await apiRequest('/api/admin/restore', { method: 'POST', body: snapshotJson });
      await refreshBootstrap();
      pushToast('Database snapshot restored successfully.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const fetchRoutePreview = useCallback(async (pickup, dropoff) => {
    try {
      const res = await apiRequest(`/api/geo/route?pickup=${encodeURIComponent(pickup)}&dropoff=${encodeURIComponent(dropoff)}`);
      return res.route;
    } catch {
      return null;
    }
  }, []);

  const createSupportTicket = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/support', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Support ticket ${res.ticket.id} submitted.`);
      return res.ticket;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const updateSupportTicket = useCallback(async (id, payload) => {
    try {
      const res = await apiRequest(`/api/support/${id}`, { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast(`Support ticket ${id} updated (${res.ticket.status}).`);
      return res.ticket;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const triggerSosAlert = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/support/sos', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`SOS Alert ${res.ticket.id} sent to Dispatch & Operations Manager!`, 'error');
      return res.ticket;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const savePlace = useCallback(async ({ label, address }) => {
    try {
      const res = await apiRequest('/api/auth/saved-places', { method: 'POST', body: { label, address } });
      await refreshBootstrap();
      pushToast(`Saved place '${res.savedPlace.label}'.`);
      return res.savedPlace;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const deleteSavedPlace = useCallback(async (id) => {
    try {
      await apiRequest(`/api/auth/saved-places/${id}`, { method: 'DELETE' });
      await refreshBootstrap();
      pushToast('Saved place removed.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const saveCard = useCallback(async ({
    cardType,
    cardBrand,
    cardLast4,
    cardholderName,
    cardExpiry,
    gcashNumber,
    accountName,
    label,
    isDefault = true,
  }) => {
    try {
      const res = await apiRequest('/api/auth/saved-cards', {
        method: 'POST',
        body: {
          cardType,
          cardBrand,
          cardLast4,
          cardholderName,
          cardExpiry,
          gcashNumber,
          accountName,
          label,
          isDefault,
        },
      });
      await refreshBootstrap();
      pushToast(`Saved ${res.savedCard.label}.`);
      return res.savedCard;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const deleteSavedCard = useCallback(async (id) => {
    try {
      await apiRequest(`/api/auth/saved-cards/${id}`, { method: 'DELETE' });
      await refreshBootstrap();
      pushToast('Saved card removed.');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    }
  }, [pushToast, refreshBootstrap]);

  const broadcastAnnouncement = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/admin/announcements', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast('Cooperative announcement broadcast sent.');
      return res.notification;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const updateLicensing = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/admin/licensing', { method: 'PATCH', body: payload });
      await refreshBootstrap();
      pushToast('Software license & subscription updated.');
      return res.licensing;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const issueRefund = useCallback(async (paymentId, payload) => {
    try {
      const res = await apiRequest(`/api/payments/${paymentId}/refund`, { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Authorized refund ${res.refund.id} recorded.`);
      return res.refund;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const recordChargingExpense = useCallback(async (payload) => {
    try {
      const res = await apiRequest('/api/payments/charging-expenses', { method: 'POST', body: payload });
      await refreshBootstrap();
      pushToast(`Charging expense ${res.expense.id} logged.`);
      return res.expense;
    } catch (err) {
      pushToast(err.message, 'error');
      return null;
    }
  }, [pushToast, refreshBootstrap]);

  const resetDemo = useCallback(async () => {
    try {
      await apiRequest('/api/admin/reset-demo', { method: 'POST' });
      await accessOfflineQueue(() => []);
      setOfflineQueue([]);
      setActiveTripId(null);
      await refreshBootstrap();
      pushToast('System records reset to baseline.');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast, refreshBootstrap]);

  const activeTrip = useMemo(() => {
    if (activeTripId) {
      const found = bookings.find(b => b.id === activeTripId);
      if (found) return found;
    }
    return bookings.find(b => ['pending', 'accepted', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status)) || null;
  }, [activeTripId, bookings]);

  const value = {
    appSurface,
    workspace,
    setWorkspace: switchWorkspace,
    adminProfile,
    setAdminProfile: switchAdminProfile,
    strictAuthMode,
    setStrictAuthMode,
    allowDemoSwitch,
    otpProviderConfigured,
    passengerAuthenticated,
    driverAuthenticated,
    webPortalAuthenticated,
    soundAlertsEnabled,
    toggleSoundAlerts,
    currentUser,
    storageMode,
    wsConnected,
    wsStats,
    cacheStats,
    integrations,
    loading,
    apiConnected,
    fleet,
    drivers,
    bookings,
    bookingSchedules,
    driverAssignments,
    bookingResponses,
    bookingStatusHistory,
    ledger,
    remittances,
    serviceAreas,
    discountPolicies,
    chargingStations,
    chargingSessions,
    downtimeRecords,
    supportTickets,
    refunds,
    chargingExpenses,
    savedPlaces,
    savedCards,
    licensing,
    gpsLogs,
    rangePolicy,
    setRangePolicy,
    governance,
    notifications,
    activity,
    pilotMetrics,
    auditLogs,
    organizations,
    users,
    rolePermissions,
    stats,
    activeTrip,
    setActiveTripId,
    isOffline,
    simulatedOffline,
    setSimulatedOffline: handleSetSimulatedOffline,
    offlineQueue,
    syncOfflineQueue,
    toasts,
    pushToast,
    appBuildId: getAppBuildId(),
    updateAvailable,
    checkingUpdate,
    checkAppUpdate,
    applyAppUpdate,
    refreshBootstrap,
    loginWithCredentials,
    loginDemoRole,
    requestRegistrationOtp,
    registerPassenger,
    logoutPassenger,
    logoutDriver,
    logoutWebPortal,
    changePassword,
    requestPasswordReset,
    resetPasswordWithCode,
    updateProfile,
    switchDriverAccount,
    createBooking,
    fetchEligibleDrivers,
    selectBookingDriver,
    cancelBooking,
    createStreetHail,
    assignBooking,
    autoMatchBooking,
    acceptTrip,
    declineTrip,
    expireBookingOffer,
    advanceTrip,
    submitFeedback,
    updateDriverAvailability,
    createDriver,
    provisionDriverAccount,
    updateDriver,
    updateVehicleTelemetry,
    createVehicle,
    updateVehicle,
    startChargingSession,
    completeChargingSession,
    logDowntime,
    resolveDowntime,
    reconcileTransaction,
    submitRemittance,
    verifyRemittance,
    updateServiceArea,
    createDiscountPolicy,
    updateDiscountPolicy,
    createUser,
    updateUser,
    deleteUser,
    clearAuditLogs,
    updateGovernance,
    createOrganization,
    createSupportTicket,
    updateSupportTicket,
    triggerSosAlert,
    savePlace,
    deleteSavedPlace,
    saveCard,
    deleteSavedCard,
    broadcastAnnouncement,
    updateLicensing,
    issueRefund,
    recordChargingExpense,
    markAllNotificationsRead,
    exportBackup,
    restoreBackup,
    fetchRoutePreview,
    resetDemo,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
