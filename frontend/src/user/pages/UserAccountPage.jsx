import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  KeyRound,
  LifeBuoy,
  LogOut,
  MapPin,
  Phone,
  WalletCards,
  User,
  Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { InitialsAvatar, MobileMenuRow, MobileSubHeader } from '@/components/mobile/MobilePrimitives.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Modern Settings-Hub User Account screen designed for instant clarity:
 * - Clean Navy Rider Summary Card with Quick Stats
 * - Plain-language Menu Groups (no confusing truncated tabs or crowded forms)
 * - Focused single-purpose drill-down views with clear "Back to Account" header
 */
export default function UserAccountPage({
  currentUser,
  passengerTrips = [],
  serviceAreas = [],
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  onSaveProfile,
  onLogout,
  onPayments,
}) {
  const { soundAlertsEnabled, supportTickets } = useApp();
  const [view, setView] = useState('hub'); // hub | profile | security | alerts | coverage | support
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedTimerRef = React.useRef(null);

  React.useEffect(() => () => {
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
  }, []);

  const displayName = currentUser?.fullName || editName || 'Rider';
  const displayEmail = currentUser?.email || '';
  const phoneDisplay = currentUser?.phone || currentUser?.phoneMasked || '';
  const hasPhone = Boolean(phoneDisplay);
  const tripCount = passengerTrips.filter(t => t.status === 'completed').length;
  const ticketCount = (supportTickets || []).filter(t => !['resolved', 'closed'].includes(t.status)).length;

  async function handleSubmitProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setSavedNotice(false);
    try {
      if (!await onSaveProfile(e)) return;
      setSavedNotice(true);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  }

  React.useEffect(() => { window.scrollTo(0, 0); }, [view]);
  if (view !== 'hub') {
    const viewTitles = {
      profile: 'Personal Information',
      security: 'Password & Security',
      alerts: 'Ride Alerts & Sounds',
      coverage: 'Service Areas & Fares',
      support: 'Help and safety',
    };

    return (
      <section className="space-y-3.5 max-w-[730px] mx-auto">
        <MobileSubHeader
          parentLabel="Account"
          title={viewTitles[view] || 'Account Settings'}
          onBack={() => setView('hub')}
        />

        {view === 'profile' && (
          <form onSubmit={handleSubmitProfile} className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#0b1f3a]">Contact Profile</div>
                <div className="text-[11px] text-slate-500">Update your display name and mobile number.</div>
              </div>
              {savedNotice && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 size={12} />
                  <span>Saved</span>
                </span>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <Label htmlFor="acct-full-name" className="text-[11px] font-semibold text-slate-600">
                  Full Name
                </Label>
                <div className="relative mt-1">
                  <User size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="acct-full-name" minLength={2} maxLength={80}
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-10 rounded-lg border-slate-200 bg-slate-50/70 pl-9 text-xs font-semibold text-[#0b1f3a] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="acct-email-ro" className="text-[11px] font-semibold text-slate-600">
                  Email Address
                </Label>
                <Input
                  id="acct-email-ro"
                  value={displayEmail}
                  disabled
                  className="mt-1 h-10 rounded-lg border-slate-200 bg-slate-100/80 text-xs font-medium text-slate-500"
                />
              </div>

              <div>
                <Label htmlFor="acct-mobile" className="text-[11px] font-semibold text-slate-600">
                  Mobile Number
                </Label>
                <div className="relative mt-1">
                  <Phone size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="acct-mobile"
                    type="tel"
                    inputMode="tel"
                    value={editPhone}
                    onChange={e => setEditPhone(e.target.value)}
                    placeholder={phoneDisplay || '0917 000 0000'}
                    className="h-10 rounded-lg border-slate-200 bg-slate-50/70 pl-9 text-xs font-semibold text-[#0b1f3a] focus:bg-white"
                  />
                </div>
                <p className="mt-1 text-[10.5px] text-slate-400">
                  {hasPhone
                    ? `Current on file: ${phoneDisplay}`
                    : 'Optional — enter a new mobile number to link it.'}
                </p>
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={savingProfile}
              className="h-10 w-full rounded-lg bg-[#2563eb] text-xs font-bold text-white shadow-xs hover:bg-[#1d4ed8]"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        )}

        {view === 'security' && <ChangePasswordCard defaultOpen />}

        {view === 'alerts' && <NotificationAlertsCard />}

        {view === 'support' && <SupportRequestCard relatedBookings={passengerTrips} defaultOpen />}

        {view === 'coverage' && (
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                <MapPin size={16} />
              </div>
              <div>
                <div className="text-sm font-bold text-[#0b1f3a]">Bukidnon EV Taxi Corridor</div>
                <div className="text-[11px] text-slate-500">Service areas and meter rates</div>
              </div>
            </div>
            <div className="space-y-2">
              {serviceAreas.map(area => (
                <div key={area.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div>
                    <div className="font-bold text-[#0b1f3a]">{area.name}</div>
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-600">
                      <Zap size={11} className="text-[#2563eb]" />
                      <span>Base ₱{area.baseFarePhp ?? area.baseFlagdownPhp ?? 45} + ₱{area.perKmPhp ?? 14}/km</span>
                    </div>
                  </div>
                  <StatusBadge status={area.authorityStatus || area.status || 'pilot_active'} className="px-2.5 py-0.5 text-[10px] font-semibold" />
                </div>
              ))}
            </div>
            <p className="rounded-xl bg-[#eff6ff]/70 p-3 text-[11px] leading-relaxed text-slate-600">
              Your driver records the final meter fare and verifies any applicable discounts.
            </p>
          </div>
        )}
      </section>
    );
  }
  return <section className="ev-wide">
    <div className="ev-title"><h1>My account</h1><p>Manage your details, payments and ride preferences.</p></div>
    <div className="ev-grid">
      <div className="ev-stack">
        <div className="ev-panel">
          <div className="ev-item">
            <InitialsAvatar name={displayName} color="#087359" size="lg"/>
            <div><h2>{displayName}</h2><small>{displayEmail}</small><small>{phoneDisplay || 'No mobile number added'}</small></div>
          </div>
          <div className="ev-row py-3 border-t border-emerald-100"><span className="ev-hint">Completed rides</span><strong>{tripCount}</strong></div>
        </div>
        <div className="ev-panel">
          <h2>Account settings</h2>
          <MobileMenuRow icon={User} title="Personal information" subtitle="Edit your name and mobile number" onClick={() => setView('profile')}/>
          <MobileMenuRow icon={WalletCards} title="Payment methods" subtitle="Choose a method or review transactions" onClick={onPayments}/>
          <MobileMenuRow icon={KeyRound} title="Password and security" subtitle="Change your password" onClick={() => setView('security')}/>
        </div>
      </div>
      <div className="ev-stack">
        <div className="ev-panel">
          <h2>Preferences and help</h2>
          <MobileMenuRow icon={Bell} title="Ride alerts" subtitle="Sounds and browser notifications" badge={soundAlertsEnabled ? 'On' : 'Off'} onClick={() => setView('alerts')}/>
          <MobileMenuRow icon={MapPin} title="Service areas and fares" subtitle="Check coverage and rates" onClick={() => setView('coverage')}/>
          <MobileMenuRow icon={LifeBuoy} title="Help and safety" subtitle="Get assistance or follow up on a ticket" badge={ticketCount || undefined} onClick={() => setView('support')}/>
        </div>
        <UpdateAppCard variant="card"/><InstallAppBanner appLabel="BUKTRAMCO EV Taxi"/>
        <button type="button" className="ev-secondary text-rose-800" onClick={() => window.confirm('Sign out of this account?') && onLogout()}><LogOut size={17}/>Sign out</button>
      </div>
    </div>
  </section>;
}
