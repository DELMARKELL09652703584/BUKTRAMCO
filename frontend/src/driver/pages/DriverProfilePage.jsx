import React, { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Bell,
  KeyRound,
  LifeBuoy,
  LocateFixed,
  LogOut,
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
  const { soundAlertsEnabled, supportTickets } = useApp();
  const [view, setView] = useState('hub'); // hub | duty | hubs | security | alerts | support

  const driverName = activeDriver?.name || currentUser?.fullName || 'Driver';
  const driverEmail = currentUser?.email || '';
  const unitBattery = vehicle?.battery ?? activeDriver?.battery;
  const availableBays = chargingStations.reduce((sum, s) => sum + (s.availableBays || 0), 0);
  const totalBays = chargingStations.reduce((sum, s) => sum + (s.totalBays || 0), 0);
  const ticketCount = (supportTickets || []).filter(t => !['resolved','closed'].includes(t.status)).length;

  React.useEffect(() => { window.scrollTo(0, 0); }, [view]);

  if (view !== 'hub') {
    const viewTitles = {
      duty: 'GPS and vehicle',
      hubs: 'Charging Hubs Directory',
      security: 'Password & Security',
      alerts: 'Ride Alerts & Sounds',
      support: 'Help and safety',
    };

    return (
      <section className="space-y-3.5 max-w-[730px] mx-auto">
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
                  <div className="text-[11px] text-slate-500">Shares location while online with device permission</div>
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
                  <div className="mt-0.5 font-bold text-[#0b1f3a]">{activeDriver?.licenseNo || 'Not on file'}</div>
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
    <section className="ev-wide">
      <div className="ev-title"><h1>Driver profile</h1><p>Manage your vehicle, alerts and account security.</p></div>
      <div className="ev-grid">
        <div className="ev-stack">
          <div className="ev-panel">
            <div className="ev-item">
              <InitialsAvatar name={driverName} color="#106851" size="md" online={driverOnline} />
              <div><strong>{driverName}</strong><p className="ev-hint break-all">{driverEmail}</p></div>
            </div>
            <div className="ev-row py-3 border-t border-emerald-100"><span className="ev-hint">Shift</span><strong>{driverOnline ? 'Online' : 'Offline'}</strong></div>
            <div className="ev-row"><span className="ev-hint">{vehicle?.id || 'No unit assigned'}</span><strong>{unitBattery == null ? '—' : unitBattery + '% battery'}</strong></div>
          </div>
          <div className="ev-panel">
            <h2>Duty &amp; EV unit</h2>
            <MobileMenuRow
              icon={LocateFixed}
              title="GPS and vehicle"
              subtitle={vehicle ? `${vehicle.id} · ${vehicle.plate} (${vehicle.model})` : 'GPS tracking & unit compliance'}
              badge={gpsSharing ? 'GPS On' : 'GPS Off'}
              badgeTone={gpsSharing ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}
              onClick={() => setView('duty')}
            />
            <MobileMenuRow
              icon={BatteryCharging}
              title="Charging Hubs Directory"
              subtitle="Valencia & Malaybalay DC fast charger bays"
              badge={`${availableBays}/${totalBays} free`}
              badgeTone="bg-[#e7f6ef] text-[#087359]"
              onClick={() => setView('hubs')}
            />
          </div>

        </div>
        <div className="ev-stack">
          <div className="ev-panel">
            <h2>Security &amp; support</h2>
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
              badgeTone={soundAlertsEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}
              onClick={() => setView('alerts')}
            />
            <MobileMenuRow
              icon={LifeBuoy}
              iconBg="bg-rose-50 text-rose-600"
              title="Help and safety"
              subtitle="Incidents, fare disputes, lost & found, SOS"
              badge={ticketCount > 0 ? `${ticketCount} open` : undefined}
              badgeTone="bg-amber-50 text-amber-700"
              onClick={() => setView('support')}
            />
          </div>

          <UpdateAppCard variant="card" />
          <InstallAppBanner appLabel="BUKTRAMCO Driver" />

          {onLogout && <button type="button" className="ev-secondary text-rose-800" onClick={() => window.confirm('Sign out of your driver account?') && onLogout()}><LogOut size={17}/>Sign out</button>}
        </div>
      </div>
    </section>
  );
}
