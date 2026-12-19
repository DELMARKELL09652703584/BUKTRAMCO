import React, { useState } from 'react';
import {
  CheckCircle2,
  LifeBuoy,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  User,
  Zap,
} from 'lucide-react';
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

const ACCOUNT_TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'help', label: 'Support', icon: LifeBuoy },
  { id: 'app', label: 'App & Area', icon: Smartphone },
];

/**
 * Clean, modern Passenger Account screen designed for instant clarity:
 * - Spacious Navy rider card (no text collision or awkward wrapping)
 * - Stacked icon+label 3-tab bar with zero text truncation on mobile viewports
 * - Organized Profile & Security, Support & Alerts, and Service Area & App views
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
  const [section, setSection] = useState('profile');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedTimerRef = React.useRef(null);

  React.useEffect(() => () => {
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
  }, []);

  const displayName = currentUser?.fullName || editName || 'Rider';
  const displayEmail = currentUser?.email || 'passenger@buktramco.ph';
  const contactText = currentUser?.phone || currentUser?.phoneMasked || 'No mobile added';
  const tripCount = passengerTrips.length;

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

  return (
    <section className="space-y-3.5">
      {/* Page Header matching UserHomePage typography */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">Passenger Settings</div>
          <h2 className="truncate font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">
            Account
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-blue-200 bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#2563eb] tabular-nums">
          {tripCount} ride{tripCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* Spacious Navy Rider Identity Card */}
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

        <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-blue-100/90">
            <Phone size={11} className="shrink-0 text-blue-200" />
            <span className="truncate">{contactText}</span>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25 cursor-pointer"
            >
              <LogOut size={12} />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </div>

      {/* Zero-Truncation 3-Tab Segmented Navigation */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200/90 bg-white p-1 shadow-2xs">
        {ACCOUNT_TABS.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              type="button"
              key={id}
              onClick={() => setSection(id)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold leading-none transition cursor-pointer sm:flex-row sm:gap-1.5',
                active
                  ? 'bg-[#2563eb] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0b1f3a]',
              )}
            >
              <Icon size={14} strokeWidth={active ? 2.2 : 1.9} />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {section === 'profile' && (
        <div className="space-y-3">
          <form onSubmit={handleSubmitProfile} className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  <User size={15} />
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#0b1f3a]">Personal Details</div>
                  <div className="text-[11px] text-slate-500">Shown to assigned EV drivers during trips</div>
                </div>
              </div>
              {savedNotice && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                  <CheckCircle2 size={11} />
                  <span>Saved</span>
                </span>
              )}
            </div>

            <div className="space-y-2.5 pt-0.5">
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
                    placeholder={currentUser?.phoneMasked || '0917 000 0000'}
                    className="h-10 rounded-lg border-slate-200 bg-slate-50/70 pl-9 text-xs font-semibold text-[#0b1f3a] focus:bg-white"
                  />
                </div>
                <p className="mt-1 text-[10.5px] text-slate-400">
                  {currentUser?.phoneMasked
                    ? `Current on file: ${currentUser.phoneMasked}`
                    : 'Add your mobile number so drivers can reach you quickly.'}
                </p>
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={savingProfile}
              className="h-10 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white shadow-xs hover:bg-[#1d4ed8]"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </form>

          <ChangePasswordCard />
        </div>
      )}

      {section === 'help' && (
        <div className="space-y-3">
          <NotificationAlertsCard />
          <SupportRequestCard relatedBookings={passengerTrips} />
        </div>
      )}

      {section === 'app' && (
        <div className="space-y-3">
          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                <MapPin size={15} />
              </div>
              <div>
                <div className="text-[13px] font-bold text-[#0b1f3a]">Service Coverage Areas</div>
                <div className="text-[11px] text-slate-500">Active EV taxi routes &amp; metered rates</div>
              </div>
            </div>
            <div className="space-y-2 pt-0.5">
              {serviceAreas.map(area => (
                <div key={area.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div>
                    <div className="font-bold text-[#0b1f3a]">{area.name}</div>
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-slate-500">
                      <Zap size={11} className="text-[#2563eb]" />
                      <span>Base ₱{area.baseFarePhp ?? area.baseFlagdownPhp ?? 45} + ₱{area.perKmPhp ?? 14}/km</span>
                    </div>
                  </div>
                  <StatusBadge status={area.authorityStatus || area.status || 'pilot_active'} className="px-2.5 py-0.5 text-[10px] font-semibold" />
                </div>
              ))}
            </div>
          </div>

          <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
        </div>
      )}

      {/* Always-accessible Version & Update footer card */}
      <UpdateAppCard variant="card" />
    </section>
  );
}
