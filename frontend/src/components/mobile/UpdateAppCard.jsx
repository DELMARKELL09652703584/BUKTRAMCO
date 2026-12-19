import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';

/**
 * Mobile PWA update UI:
 * - variant="icon": compact 1-tap Update / Sync button for the MobileShell top bar.
 * - variant="banner": auto-appears at top of MobileShell whenever a new deploy is detected.
 * - variant="card": Check Update / Update Now card inside User Account, Driver Profile & Sign-in.
 */
export default function UpdateAppCard({ variant = 'card' }) {
  const { updateAvailable, checkingUpdate, appBuildId, checkAppUpdate, applyAppUpdate } = useApp();

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={updateAvailable ? applyAppUpdate : checkAppUpdate}
        disabled={checkingUpdate}
        title={updateAvailable ? 'Update available — tap to install' : `Check for updates (Build ${appBuildId || 'latest'})`}
        aria-label={updateAvailable ? 'Install app update' : 'Check for app updates'}
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#0b1f3a] transition hover:bg-[#eff6ff] hover:text-[#2563eb] cursor-pointer disabled:opacity-60"
      >
        <RefreshCw size={15} className={checkingUpdate ? 'animate-spin text-[#2563eb]' : updateAvailable ? 'text-[#2563eb]' : ''} />
        {updateAvailable && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#2563eb] ring-2 ring-white animate-pulse" />
        )}
      </button>
    );
  }

  if (variant === 'banner') {
    if (!updateAvailable) return null;
    return (
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-blue-200 bg-[#eff6ff] px-4 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles size={14} className="shrink-0 text-[#2563eb]" />
          <div className="min-w-0">
            <div className="truncate font-extrabold text-[#0b1f3a]">New App Update Available</div>
            <div className="truncate text-[10px] font-medium text-[#475569]">Tap Update to load latest design &amp; fixes</div>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={applyAppUpdate}
          className="h-7.5 shrink-0 gap-1 rounded-lg bg-[#2563eb] px-2.5 text-[11px] font-bold text-white hover:bg-[#0b1f3a]"
        >
          <RefreshCw size={11} />
          <span>Update Now</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs shadow-xs">
      <div className="min-w-0">
        <div className="font-extrabold text-[#0b1f3a]">
          {updateAvailable ? 'Update Ready to Install' : 'App Updates'}
        </div>
        <div className="mt-0.5 truncate text-[10.5px] text-[#64748b]">
          {updateAvailable
            ? 'New design & system update available'
            : `Build ${appBuildId || 'latest'} · Synced with live server`}
        </div>
      </div>
      {updateAvailable ? (
        <Button
          type="button"
          size="sm"
          onClick={applyAppUpdate}
          className="h-8.5 shrink-0 gap-1.5 rounded-xl bg-[#2563eb] px-3 text-[11px] font-bold text-white hover:bg-[#0b1f3a]"
        >
          <RefreshCw size={12} />
          <span>Update Now</span>
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={checkingUpdate}
          onClick={checkAppUpdate}
          className="h-8.5 shrink-0 gap-1.5 rounded-xl border-[#e2e8f0] bg-[#f8fafc] px-3 text-[11px] font-bold text-[#2563eb] hover:bg-[#eff6ff]"
        >
          <RefreshCw size={12} className={checkingUpdate ? 'animate-spin' : ''} />
          <span>{checkingUpdate ? 'Checking...' : 'Check Update'}</span>
        </Button>
      )}
    </div>
  );
}
