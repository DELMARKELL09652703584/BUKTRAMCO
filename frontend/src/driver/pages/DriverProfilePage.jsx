import React, { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Bell,
  KeyRound,
  LifeBuoy,
  LocateFixed,
  LogOut,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { InitialsAvatar, MobileMenuRow, MobileSubHeader } from '@/components/mobile/MobilePrimitives.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Modern Settings-Hub Driver Profile screen sharing identical design language
 * with UserAccountPage: clean Navy identity card, organized duty/charging/support rows,
 * focused drill-down screens, and clear Sign Out action.
 */
export default function DriverProfilePage({
  activeDriver,
  currentUser,
  driverTrips = [],
  vehicle,
  driverOnline,
  gpsSharing,
  setGpsSharing,
  chargingStations = [],
  onLogout,
}) {
  const { soundAlertsEnabled, supportTickets, appBuildId } = useApp();
  const [view, setView] = useState('hub'); // hub | duty | hubs | security | alerts | support

  const driverName = activeDriver?.name || currentUser?.fullName || 'Driver';
  const driverEmail = currentUser?.email || '';
  const unitBattery = vehicle?.battery ?? activeDriver?.battery ?? 80;
  const availableBays = chargingStations.reduce((sum, s) => sum + (s.availableBays || 0), 0);
  const totalBays = chargingStations.reduce((sum, s) => sum + (s.totalBays || 0), 0);
  const ticketCount = (supportTickets || []).length;

  if (view !== 'hub') {
    const viewTitles = {
      duty: 'Live GPS & EV Unit',
      hubs: 'Charging Hubs Directory',
      security: 'Password & Security',
      alerts: 'Ride Alerts & Sounds',
      support: 'Help Desk & 24/7 SOS',
    };

    return (
      <section className="space-y-3.5">
        <MobileSubHeader
          parentLabel="Driver Profile"
          title={viewTitles[view] || 'Driver Settings'}
          onBack={() => setView('hub')}
        />

        {view === 'duty' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  <LocateFixed size={17} />
                </div>
                <div>
                  <div className="font-bold text-[#0b1f3a]">Automatic Live GPS Sharing</div>
                  <div className="text-[11px] text-slate-500">Auto-streams coordinates every ~8s while Online</div>
                </div>
              </div>
              <Switch checked={gpsSharing} onCheckedChange={setGpsSharing} aria-label="Toggle automatic live GPS" />
            </div>

            <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
              <div className="text-sm font-bold text-[#0b1f3a]">Assigned Electric Vehicle</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[10.5px] font-medium text-slate-500">Unit &amp; Model</div>
                  <div className="mt-0.5 font-bold text-[#0b1f3a]">
                    {vehicle ? `${vehicle.id} · ${vehicle.model}` : 'Unassigned'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[10.5px] font-medium text-slate-500">Plate Number</div>
                  <div className="mt-0.5 font-bold text-[#0b1f3a]">{vehicle?.plate || '—'}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[10.5px] font-medium text-slate-500">LTFRB Case</div>
                  <div className="mt-0.5 font-bold text-[#0b1f3a]">{vehicle?.ltfrbCaseNo || 'Pending'}</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[10.5px] font-medium text-slate-500">LTO License</div>
                  <div className="mt-0.5 font-bold text-[#0b1f3a]">{activeDriver?.licenseNo || 'Verified'}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'hubs' && (
          <div className="space-y-3">
            <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
              <div className="text-sm font-bold text-[#0b1f3a]">Corridor Charging Stations</div>
              {chargingStations.map(st => (
                <div key={st.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[#0b1f3a]">{st.name}</div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      {st.chargerType} · {st.powerKw} kW · <strong className="text-[#2563eb]">{st.availableBays}/{st.totalBays} bays free</strong>
                    </div>
                  </div>
                  <StatusBadge status={st.status} className="shrink-0 px-2.5 py-0.5 text-[9.5px] font-semibold" />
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

        {view === 'security' && <ChangePasswordCard defaultOpen />}

        {view === 'alerts' && <NotificationAlertsCard />}

        {view === 'support' && <SupportRequestCard relatedBookings={driverTrips} defaultOpen />}
      </section>
    );
  }

  return (
    <section className="space-y-3.5">
      {/* Unified Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">Driver &amp; EV Assignment</div>
          <h2 className="truncate font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">
            Profile
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 tabular-nums">
          v{appBuildId || 'latest'}
        </span>
      </div>

      {/* Spacious Navy Driver Summary Card */}
      <div className="space-y-3 rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#123261] to-[#1d4ed8] p-4 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <InitialsAvatar
            name={driverName}
            color="#2563eb"
            size="md"
            online={driverOnline}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-bold leading-tight">{driverName}</span>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                <Star size={10} fill="currentColor" />
                <span>{(activeDriver?.rating || 4.9).toFixed(1)}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                <ShieldCheck size={10} />
                <span>Verified</span>
              </span>
            </div>
            <div className="mt-0.5 truncate text-xs text-blue-100/85">
              {driverEmail || `${activeDriver?.id || 'Driver'} · LTO ${activeDriver?.licenseNo || 'Verified'}`}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/10 p-2.5 text-center backdrop-blur-xs">
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-blue-200">Unit</div>
            <div className="truncate text-xs font-bold">{vehicle?.id || 'EV-01'}</div>
          </div>
          <div className="min-w-0 border-x border-white/15 px-1">
            <div className="text-[10px] font-medium text-blue-200">Battery</div>
            <div className="truncate text-xs font-bold tabular-nums">{unitBattery}%</div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-blue-200">Shift</div>
            <div className="truncate text-xs font-bold">{driverOnline ? 'Online' : 'Offline'}</div>
          </div>
        </div>
      </div>

      {/* Group 1: Duty & EV Operations */}
      <div className="space-y-1.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Duty &amp; EV Unit
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
          <MobileMenuRow
            icon={LocateFixed}
            title="Live GPS & EV Unit"
            subtitle={vehicle ? `${vehicle.id} · ${vehicle.plate} (${vehicle.model})` : 'GPS tracking & unit compliance'}
            badge={gpsSharing ? 'GPS On' : 'GPS Off'}
            badgeTone={gpsSharing ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}
            onClick={() => setView('duty')}
          />
          <MobileMenuRow
            icon={BatteryCharging}
            title="Charging Hubs Directory"
            subtitle="Valencia & Malaybalay DC fast charger bays"
            badge={`${availableBays}/${totalBays} free`}
            badgeTone="bg-[#eff6ff] text-[#2563eb]"
            onClick={() => setView('hubs')}
          />
        </div>
      </div>

      {/* Group 2: Security & Support */}
      <div className="space-y-1.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Security &amp; Support
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
          <MobileMenuRow
            icon={KeyRound}
            title="Password & Security"
            subtitle="Update your driver account password"
            onClick={() => setView('security')}
          />
          <MobileMenuRow
            icon={Bell}
            title="Ride Alerts & Sounds"
            subtitle="Booking chime ringtones & pop-up alerts"
            badge={soundAlertsEnabled ? 'On' : 'Off'}
            badgeTone={soundAlertsEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}
            onClick={() => setView('alerts')}
          />
          <MobileMenuRow
            icon={LifeBuoy}
            iconBg="bg-rose-50 text-rose-600"
            title="Help Desk & 24/7 SOS"
            subtitle="Incidents, fare disputes, lost & found, SOS"
            badge={ticketCount > 0 ? `${ticketCount} open` : undefined}
            badgeTone="bg-amber-50 text-amber-700"
            onClick={() => setView('support')}
          />
        </div>
      </div>

      {/* Group 3: Application */}
      <div className="space-y-2.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Application
        </div>
        <UpdateAppCard variant="card" />
        <InstallAppBanner appLabel="BUKTRAMCO Driver" />
      </div>

      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 text-xs font-bold text-rose-700 transition hover:bg-rose-100 active:scale-[0.99] cursor-pointer"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      )}
    </section>
  );
}
