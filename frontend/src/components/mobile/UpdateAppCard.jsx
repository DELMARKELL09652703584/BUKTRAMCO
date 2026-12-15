import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';

/**
 * Mobile PWA update checker & activator card rendered inside User and Driver profiles.
 */
export default function UpdateAppCard() {
  const { updateAvailable, checkingUpdate, appBuildId, checkAppUpdate, applyAppUpdate } = useApp();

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
