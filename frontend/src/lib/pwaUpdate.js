/**
 * Handles Service Worker lifecycle, build-ID checks against index.html,
 * and clean cache-busting reloads for installed mobile PWAs.
 */

export function getAppBuildId() {
  return typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';
}

async function fetchRemoteBuildId() {
  if (typeof window === 'undefined' || !import.meta.env.PROD) return null;
  try {
    const res = await fetch(`/?pwa-check=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/<meta\s+name=["']buktramco-build["']\s+content=["']([^"']+)["']/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export async function checkForPwaUpdate(registration) {
  if (typeof window === 'undefined') return { hasUpdate: false, latestBuildId: getAppBuildId() };
  if (registration?.waiting) {
    return { hasUpdate: true, latestBuildId: null };
  }
  if (registration?.update) {
    try {
      await registration.update();
    } catch {
      // ignore transient offline SW update failures
    }
    if (registration.waiting) {
      return { hasUpdate: true, latestBuildId: null };
    }
  }
  const remoteBuildId = await fetchRemoteBuildId();
  if (remoteBuildId && remoteBuildId !== getAppBuildId()) {
    return { hasUpdate: true, latestBuildId: remoteBuildId };
  }
  return { hasUpdate: false, latestBuildId: getAppBuildId() };
}

export function registerPwaUpdates(onUpdateAvailable) {
  if (typeof window === 'undefined') {
    return { checkNow: async () => ({ hasUpdate: false, latestBuildId: 'dev' }), cleanup: () => {} };
  }

  let registrationRef = null;
  let disposed = false;

  async function runCheck() {
    if (disposed) return { hasUpdate: false, latestBuildId: getAppBuildId() };
    const result = await checkForPwaUpdate(registrationRef);
    if (!disposed && result.hasUpdate) {
      onUpdateAvailable(true);
    }
    return result;
  }

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (disposed) return;
        registrationRef = reg;
        if (reg.waiting) onUpdateAvailable(true);
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              onUpdateAvailable(true);
            }
          });
        });
        runCheck().catch(() => {});
      })
      .catch(() => {});
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'visible') {
      runCheck().catch(() => {});
    }
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
  const startupTimer = window.setTimeout(() => runCheck().catch(() => {}), 1200);
  const pollTimer = window.setInterval(() => runCheck().catch(() => {}), 60 * 1000);

  return {
    checkNow: runCheck,
    cleanup: () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearTimeout(startupTimer);
      window.clearInterval(pollTimer);
    },
  };
}

export async function applyPwaUpdate() {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && !reg.waiting && reg.update) {
        try {
          await reg.update();
        } catch {
          // ignore transient offline update failures
        }
      }
      if (reg?.waiting) {
        const controllerChanged = new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          navigator.serviceWorker.addEventListener('controllerchange', finish, { once: true });
          window.setTimeout(finish, 700);
        });
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        await controllerChanged;
      }
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
  } finally {
    window.location.reload();
  }
}
