import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  LifeBuoy,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn } from '@/lib/utils.js';

function MenuRow({
  icon: Icon,
  iconBg = 'bg-[#eff6ff] text-[#2563eb]',
  title,
  subtitle,
  badge,
  badgeTone = 'bg-slate-100 text-slate-600',
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/90 active:bg-slate-100/80 cursor-pointer"
    >
      <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconBg)}>
        <Icon size={17} strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold text-[#0b1f3a]">{title}</div>
        <div className="mt-0.5 truncate text-[11px] text-slate-500">{subtitle}</div>
      </div>
      {badge && (
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', badgeTone)}>
          {badge}
        </span>
      )}
      <ChevronRight size={16} className="shrink-0 text-slate-400" />
    </button>
  );
}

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
}) {
  const { soundAlertsEnabled, supportTickets, appBuildId } = useApp();
  const [view, setView] = useState('hub'); // hub | profile | security | alerts | coverage | support
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedTimerRef = React.useRef(null);

  React.useEffect(() => () => {
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
  }, []);

  const displayName = currentUser?.fullName || editName || 'Rider';
  const displayEmail = currentUser?.email || 'passenger@buktramco.ph';
  const phoneDisplay = currentUser?.phone || currentUser?.phoneMasked || '';
  const hasPhone = Boolean(phoneDisplay);
  const tripCount = passengerTrips.length;
  const ticketCount = (supportTickets || []).length;

  async function handleSubmitProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setSavedNotice(false);
    try {
      await onSaveProfile(e);
      setSavedNotice(true);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  }

  // Focused Sub-Screen Header
  if (view !== 'hub') {
    const viewMeta = {
      profile: { title: 'Personal Information', subtitle: 'Update your name & contact number' },
      security: { title: 'Password & Security', subtitle: 'Manage your sign-in password' },
      alerts: { title: 'Ride Alerts & Sounds', subtitle: 'Control sound chimes and push alerts' },
      coverage: { title: 'Service Areas & Fares', subtitle: 'Active routes & metered fare guide' },
      support: { title: 'Help Desk & 24/7 SOS', subtitle: 'Complaints, lost & found, emergency help' },
    }[view] || { title: 'Account Settings', subtitle: '' };

    return (
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setView('hub')}
            aria-label="Back to Account"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b1f3a] shadow-2xs transition hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#2563eb]">Account</div>
            <h2 className="truncate font-sans text-[18px] font-bold tracking-tight text-[#0b1f3a]">
              {viewMeta.title}
            </h2>
          </div>
        </div>

        {view === 'profile' && (
          <form onSubmit={handleSubmitProfile} className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#0b1f3a]">Contact Profile</div>
                <div className="text-[11px] text-slate-500">Shared only with your assigned driver during rides</div>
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
                    id="acct-full-name"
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
                <div className="text-[11px] text-slate-500">Approved pilot cities &amp; metered tariff</div>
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
              Minimum metered fare is <strong className="text-[#0b1f3a]">₱55</strong>. Senior Citizen (RA 9994) and PWD (RA 10754) 20% discounts can be selected before confirming your ride.
            </p>
          </div>
        )}
      </section>
    );
  }

  // Main Settings Hub View
  return (
    <section className="space-y-3.5">
      {/* Page Title */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">Manage profile &amp; preferences</div>
          <h2 className="truncate font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">
            Account
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 tabular-nums">
          v{appBuildId || 'latest'}
        </span>
      </div>

      {/* Modern Navy Rider Profile Hero Card */}
      <div className="space-y-3 rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#123261] to-[#1d4ed8] p-4 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <InitialsAvatar
            name={displayName}
            color="#2563eb"
            size="md"
            online
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-bold leading-tight">{displayName}</span>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                <ShieldCheck size={10} />
                <span>Verified</span>
              </span>
            </div>
            <div className="mt-0.5 truncate text-xs text-blue-100/85">
              {displayEmail}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/10 p-2.5 text-center backdrop-blur-xs">
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-blue-200">Trips</div>
            <div className="truncate text-xs font-bold tabular-nums">{tripCount}</div>
          </div>
          <div className="min-w-0 border-x border-white/15 px-1">
            <div className="text-[10px] font-medium text-blue-200">Mobile</div>
            <div className="truncate text-xs font-bold">{hasPhone ? phoneDisplay : 'Not set'}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-medium text-blue-200">Corridor</div>
            <div className="truncate text-xs font-bold">Bukidnon</div>
          </div>
        </div>
      </div>

      {/* Group 1: Account & Security */}
      <div className="space-y-1.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Profile &amp; Security
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
          <MenuRow
            icon={User}
            title="Personal Information"
            subtitle={hasPhone ? `${displayName} · ${phoneDisplay}` : `${displayName} · Add mobile number`}
            badge={hasPhone ? 'Complete' : 'Add'}
            badgeTone={hasPhone ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}
            onClick={() => setView('profile')}
          />
          <MenuRow
            icon={KeyRound}
            title="Password & Security"
            subtitle="Change your sign-in password anytime"
            onClick={() => setView('security')}
          />
        </div>
      </div>

      {/* Group 2: Preferences & Assistance */}
      <div className="space-y-1.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Preferences &amp; Support
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 shadow-2xs">
          <MenuRow
            icon={Bell}
            title="Ride Alerts & Sounds"
            subtitle="Booking ringtones and phone notifications"
            badge={soundAlertsEnabled ? 'On' : 'Off'}
            badgeTone={soundAlertsEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}
            onClick={() => setView('alerts')}
          />
          <MenuRow
            icon={MapPin}
            title="Service Areas & Fares"
            subtitle="Valencia City & Malaybalay · ₱45 base + ₱14/km"
            badge={`${serviceAreas.length} cities`}
            badgeTone="bg-[#eff6ff] text-[#2563eb]"
            onClick={() => setView('coverage')}
          />
          <MenuRow
            icon={LifeBuoy}
            iconBg="bg-rose-50 text-rose-600"
            title="Help Desk & 24/7 SOS"
            subtitle="Complaints, lost & found, fare disputes & SOS"
            badge={ticketCount > 0 ? `${ticketCount} open` : undefined}
            badgeTone="bg-amber-50 text-amber-700"
            onClick={() => setView('support')}
          />
        </div>
      </div>

      {/* Group 3: App Version & Install */}
      <div className="space-y-2.5">
        <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Application
        </div>
        <UpdateAppCard variant="card" />
        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
      </div>

      {/* Clean Sign Out Button */}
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
