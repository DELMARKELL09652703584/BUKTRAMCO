import React from 'react';
import { LogIn } from 'lucide-react';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';

/**
 * Compact driver identity switcher bar with credential sign-in trigger.
 */
export default function DriverIdentityBar({
  drivers,
  activeDriver,
  driverOnline,
  strictAuthMode = false,
  onSwitchDriver,
  onOpenLogin,
}) {
  return (
    <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-emerald-950/[0.08] bg-white px-3 py-2.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <InitialsAvatar
          name={activeDriver?.name || 'Driver'}
          color={activeDriver?.avatarColor || '#184a3a'}
          size="sm"
          online={driverOnline}
        />
        <div className="min-w-0 flex-1">
          <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#6d8c83]">
            {strictAuthMode ? 'Verified Driver' : 'Active Driver'}
          </div>
          {strictAuthMode ? (
            <div className="truncate text-xs font-extrabold text-[#12332c]">
              {activeDriver?.name} ({activeDriver?.unit || 'Unassigned'})
            </div>
          ) : (
            <select
              aria-label="Driver shift switcher"
              value={activeDriver?.id || 'DRV-01'}
              onChange={e => onSwitchDriver(e.target.value)}
              className="w-full truncate bg-transparent text-xs font-extrabold text-[#12332c] outline-none cursor-pointer"
            >
              {drivers.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.unit || 'Unassigned'})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenLogin}
        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#d6e5df] bg-[#f4f8f6] px-2.5 py-1.5 text-[10.5px] font-bold text-[#144736] transition hover:bg-[#e3f2eb] cursor-pointer"
      >
        <LogIn size={12} />
        <span>Sign In</span>
      </button>
    </div>
  );
}
