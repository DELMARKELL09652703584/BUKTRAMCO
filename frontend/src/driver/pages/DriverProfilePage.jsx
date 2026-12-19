import React, { useState } from 'react';
import { AlertTriangle, Bell, LogOut, Smartphone, Zap } from 'lucide-react';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn } from '@/lib/utils.js';

const PROFILE_TABS = [
  { id: 'duty', label: 'Duty & Hubs', icon: Zap },
  { id: 'help', label: 'Alerts & Help', icon: Bell },
  { id: 'app', label: 'App Info', icon: Smartphone },
];

/**
 * Clean, 3-tab Driver Profile Hub organizing EV unit details, live GPS toggle,
 * charging hubs, notifications, password change, support/SOS, and PWA updates.
 */
export default function DriverProfilePage({
  activeDriver,
  currentUser,
  driverTrips = [],
  vehicle,
  driverOnline,
  gpsSharing,
  setGpsSharing,
  chargingStations,
  onLogout,
}) {
  const [section, setSection] = useState('duty');

  return (
    <div className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Driver &amp; EV Assignment</div>
        <h2 className="text-xl font-bold tracking-tight text-[#0b1f3a]">Driver Profile</h2>
      </div>

      {/* Navy Driver Identity Card */}
      <div className="space-y-3 rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#123261] p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <InitialsAvatar
              name={activeDriver?.name || 'Driver'}
              color="#2563eb"
              size="lg"
              online={driverOnline}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-base font-bold">{activeDriver?.name}</span>
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
                  ★ {activeDriver?.rating || 4.9}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-blue-100/85">
                {activeDriver?.id} · LTO: {activeDriver?.licenseNo}
              </div>
              {currentUser?.email && (
                <div className="mt-0.5 truncate text-[10.5px] text-blue-100/75">{currentUser.email}</div>
              )}
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20 cursor-pointer"
            >
              <LogOut size={12} />
              <span>Sign out</span>
            </button>
          )}
        </div>

        <div className="rounded-xl bg-white/12 px-3 py-2 text-[11px] font-medium text-blue-50">
          {vehicle ? `${vehicle.id} · ${vehicle.plate} (${vehicle.model}) · ${vehicle.ltfrbCaseNo}` : 'Unassigned EV Unit'}
        </div>
      </div>

      {/* Always-visible App Version & Check Update card */}
      <UpdateAppCard variant="card" />

      {/* 3-Tab Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
        {PROFILE_TABS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              type="button"
              key={id}
              onClick={() => setSection(id)}
              className={cn(
                'flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition cursor-pointer',
                active
                  ? 'bg-[#2563eb] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0b1f3a]',
              )}
            >
              <Icon size={12} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {section === 'duty' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs shadow-xs">
            <div>
              <div className="font-bold text-[#0b1f3a]">Automatic Live GPS Sharing</div>
              <div className="text-[11px] text-slate-500">Auto-streams coordinates every ~8s while Online</div>
            </div>
            <Switch checked={gpsSharing} onCheckedChange={setGpsSharing} />
          </div>

          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="text-sm font-bold text-[#0b1f3a]">Charging Stations Directory</div>
            {chargingStations.map(st => (
              <div key={st.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <div className="min-w-0">
                  <div className="truncate font-bold text-[#0b1f3a]">{st.name}</div>
                  <div className="mt-0.5 text-[10.5px] text-slate-500">
                    {st.chargerType} · {st.powerKw} kW · <strong className="text-[#2563eb]">{st.availableBays}/{st.totalBays} bays</strong>
                  </div>
                </div>
                <StatusBadge status={st.status} className="shrink-0 px-2 py-0.5 text-[9.5px] font-semibold" />
              </div>
            ))}
          </div>

          <Alert className="rounded-2xl border-slate-200 bg-white">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-[11px] text-slate-600">
              Standard Operations: driver-submitted battery telemetry and manual hub charging logs.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {section === 'help' && (
        <div className="space-y-3">
          <NotificationAlertsCard />
          <ChangePasswordCard />
          <SupportRequestCard relatedBookings={driverTrips} />
        </div>
      )}

      {section === 'app' && (
        <div className="space-y-3">
          <InstallAppBanner appLabel="BUKTRAMCO Driver" />
        </div>
      )}
    </div>
  );
}
