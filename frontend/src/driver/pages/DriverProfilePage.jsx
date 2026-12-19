import React from 'react';
import { AlertTriangle, LogOut } from 'lucide-react';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Driver Profile, assigned EV unit specs, GPS sharing switch,
 * and cooperative charging hubs directory.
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
  return (
    <div className="space-y-3.5">
      <div>
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#64748b]">DRIVER & EV UNIT</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#0b1f3a]">Profile & Charging Hubs</h2>
      </div>

      <div className="space-y-3 rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#102c52] p-4 text-white shadow-md shadow-slate-900/15">
        <div className="flex items-center gap-3.5">
          <InitialsAvatar
            name={activeDriver?.name || 'Marco Reyes'}
            color="#2563eb"
            size="lg"
            online={driverOnline}
          />
          <div className="min-w-0 flex-1 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-base font-extrabold">{activeDriver?.name}</span>
              <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">★ {activeDriver?.rating || 4.9}</span>
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-100/80">
              {activeDriver?.id} · LTO: {activeDriver?.licenseNo}
            </div>
            {currentUser?.email && (
              <div className="mt-0.5 truncate text-[10.5px] text-emerald-100/80">{currentUser.email}</div>
            )}
            <div className="mt-1.5 rounded-lg bg-white/12 px-2.5 py-1 text-[11px] font-semibold">
              {vehicle ? `${vehicle.id} · ${vehicle.plate} (${vehicle.model}) · ${vehicle.ltfrbCaseNo}` : 'Unassigned EV Unit'}
            </div>
          </div>
        </div>
        {onLogout && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLogout}
            className="h-8.5 w-full gap-1.5 rounded-xl border-white/25 bg-white/10 text-xs font-bold text-white hover:bg-white/20 hover:text-white"
          >
            <LogOut size={13} />
            <span>Sign Out of Driver App</span>
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 text-xs shadow-xs">
        <div>
          <div className="font-extrabold text-[#0b1f3a]">Automatic Live GPS Sharing</div>
          <div className="text-[10.5px] text-[#64748b]">Auto-streams coordinates every ~8s while Online</div>
        </div>
        <Switch checked={gpsSharing} onCheckedChange={setGpsSharing} />
      </div>

      <NotificationAlertsCard />

      <ChangePasswordCard />

      <SupportRequestCard relatedBookings={driverTrips} />

      <div className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
        <div className="text-xs font-extrabold text-[#0b1f3a]">Charging Stations Directory</div>
        {chargingStations.map(st => (
          <div key={st.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <div className="min-w-0">
              <div className="truncate font-extrabold text-[#0b1f3a]">{st.name}</div>
              <div className="mt-0.5 text-[10.5px] text-[#64748b]">
                {st.chargerType} · {st.powerKw} kW · <strong className="text-[#2563eb]">{st.availableBays}/{st.totalBays} bays</strong>
              </div>
            </div>
            <StatusBadge status={st.status} className="shrink-0 px-2 py-0.5 text-[8.5px] font-bold" />
          </div>
        ))}
      </div>

      <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />

      <UpdateAppCard variant="card" />

      <Alert className="rounded-2xl">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-[11px]">
          Standard Operations: driver-submitted battery telemetry and manual hub charging logs.
        </AlertDescription>
      </Alert>
    </div>
  );
}
