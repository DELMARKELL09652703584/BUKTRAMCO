import React from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';

/**
 * Mobile PWA update UI:
 * - variant="banner": auto-appears at top of MobileShell whenever a new deploy is detected.
 * - variant="card": Check Update / Update Now card inside User Profile & Driver Profile.
 */
export default function UpdateAppCard({ variant = 'card' }) {
  const { updateAvailable, checkingUpdate, appBuildId, checkAppUpdate, applyAppUpdate } = useApp();

  if (variant === 'banner') {
    if (!updateAvailable) return null;
    return (
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-200 bg-[#e7f6ee] px-4 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles size={14} className="shrink-0 text-[#144736]" />
          <div className="min-w-0">
            <div className="truncate font-extrabold text-[#102924]">New App Update Available</div>
            <div className="truncate text-[10px] font-medium text-[#3b6659]">Tap Update to load latest design &amp; fixes</div>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={applyAppUpdate}
          className="h-7.5 shrink-0 gap-1 rounded-lg bg-[#184a3a] px-2.5 text-[11px] font-bold text-white hover:bg-[#12382c]"
        >
          <RefreshCw size={11} />
          <span>Update Now</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-3.5 text-xs shadow-xs">
      <div className="min-w-0">
        <div className="font-extrabold text-[#12332c]">
          {updateAvailable ? 'Update Ready to Install' : 'App Updates'}
        </div>
        <div className="mt-0.5 truncate text-[10.5px] text-[#6d8c83]">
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
          className="h-8.5 shrink-0 gap-1.5 rounded-xl bg-[#184a3a] px-3 text-[11px] font-bold text-white hover:bg-[#12382c]"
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
          className="h-8.5 shrink-0 gap-1.5 rounded-xl border-[#d4e4dd] bg-[#f7fbf9] px-3 text-[11px] font-bold text-[#144736] hover:bg-[#e8f4ee]"
        >
          <RefreshCw size={12} className={checkingUpdate ? 'animate-spin' : ''} />
          <span>{checkingUpdate ? 'Checking...' : 'Check Update'}</span>
        </Button>
      )}
    </div>
  );
}
