import React from 'react';
import { Download, ExternalLink, Share, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

function detectMobileInstallEnv() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { standalone: false, inAppBrowser: false, isIos: false, isAndroid: false };
  }
  const ua = navigator.userAgent || '';
  const standalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true;
  const inAppBrowser = /FBAN|FBAV|Messenger|Instagram|Line\/|MicroMessenger/i.test(ua);
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  return { standalone, inAppBrowser, isIos, isAndroid };
}

/**
 * Mobile PWA installation prompt/guide supporting Android Chrome WebAPK install,
 * iOS Safari Add to Home Screen, and Messenger/Facebook in-app browser handoff.
 */
export default function InstallAppBanner({ appLabel = 'BUKTRAMCO App' }) {
  const [env] = React.useState(detectMobileInstallEnv);
  const [deferredPrompt, setDeferredPrompt] = React.useState(null);
  const [installed, setInstalled] = React.useState(env.standalone);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setInstalled(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (installed) return null;

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstalled(true);
      }
    } finally {
      setDeferredPrompt(null);
    }
  }

  if (deferredPrompt) {
    return (
      <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-blue-200 bg-[#eff6ff] p-3 text-xs shadow-xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] text-white">
            <Smartphone size={15} />
          </div>
          <div className="min-w-0">
            <div className="truncate font-extrabold text-[#0b1f3a]">Install {appLabel}</div>
            <div className="truncate text-[10.5px] text-[#475569]">Add to Home Screen for full-screen use</div>
          </div>
        </div>
        <Button type="button" size="sm" onClick={handleInstallClick} className="h-8 shrink-0 gap-1 rounded-xl px-3 text-[11px] font-bold">
          <Download size={12} />
          <span>Install</span>
        </Button>
      </div>
    );
  }

  if (env.inAppBrowser) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-[11px] text-amber-950">
        <ExternalLink size={15} className="mt-0.5 shrink-0 text-amber-700" />
        <div>
          <div className="font-extrabold">Install {appLabel} on Your Phone</div>
          <div className="mt-0.5 leading-relaxed text-amber-900/90">
            Tap <strong>⋯</strong> or <strong>⋮</strong> above and choose <strong>Open in Chrome / Safari</strong> so you can install it to your Home Screen.
          </div>
        </div>
      </div>
    );
  }

  if (env.isIos) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-[11px] text-slate-600 shadow-xs">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
          <Share size={15} />
        </div>
        <div>
          <div className="font-bold text-[#0b1f3a]">Install {appLabel} on iPhone</div>
          <div className="mt-0.5 leading-relaxed">
            In Safari, tap the <strong>Share</strong> icon then tap <strong>Add to Home Screen</strong>.
          </div>
        </div>
      </div>
    );
  }

  if (env.isAndroid) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-[11px] text-slate-600 shadow-xs">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
          <Smartphone size={15} />
        </div>
        <div>
          <div className="font-bold text-[#0b1f3a]">Install {appLabel} on Android</div>
          <div className="mt-0.5 leading-relaxed">
            Open Chrome menu (<strong>⋮</strong>) and tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.
          </div>
        </div>
      </div>
    );
  }

  return null;
}
