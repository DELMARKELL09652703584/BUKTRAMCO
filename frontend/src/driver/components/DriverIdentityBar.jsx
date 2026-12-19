import React from 'react';
import { UserCheck } from 'lucide-react';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';

/**
 * Clean driver identity bar with assigned vehicle badge and shift switch trigger.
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
    <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-xs">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <InitialsAvatar
          name={activeDriver?.name || 'Driver'}
          color={activeDriver?.avatarColor || '#0b1f3a'}
          size="sm"
          online={driverOnline}
        />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium text-slate-500">
            {driverOnline ? 'On Duty' : 'Off Duty'}
          </div>
          {strictAuthMode ? (
            <div className="truncate text-sm font-bold text-[#0b1f3a]">
              {activeDriver?.name} · <span className="font-semibold text-[#2563eb]">{activeDriver?.unit || 'Unassigned'}</span>
            </div>
          ) : (
            <select
              aria-label="Driver shift switcher"
              value={activeDriver?.id || 'DRV-01'}
              onChange={e => onSwitchDriver(e.target.value)}
              className="w-full truncate bg-transparent text-sm font-bold text-[#0b1f3a] outline-none cursor-pointer"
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
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-[#eff6ff]/70 px-3 py-1.5 text-[11px] font-semibold text-[#2563eb] transition hover:bg-blue-100/70 cursor-pointer"
      >
        <UserCheck size={13} />
        <span>{strictAuthMode ? 'Sign In' : 'Switch'}</span>
      </button>
    </div>
  );
}
