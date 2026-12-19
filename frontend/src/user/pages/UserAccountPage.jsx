import React, { useState } from 'react';
import { Bell, LogOut, MapPin, ShieldCheck, Smartphone, User } from 'lucide-react';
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
  { id: 'help', label: 'Alerts & Help', icon: Bell },
  { id: 'app', label: 'Coverage & App', icon: Smartphone },
];

/**
 * Organized Passenger Account screen with clean Navy rider card
 * and 3 focused tabs (Profile, Alerts & Help, Coverage & App) instead of a long form stack.
 */
export default function UserAccountPage({
  currentUser,
  passengerTrips = [],
  serviceAreas,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  onSaveProfile,
  onLogout,
}) {
  const [section, setSection] = useState('profile');

  return (
    <section className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Passenger Settings</div>
        <h2 className="text-xl font-bold tracking-tight text-[#0b1f3a]">My Account</h2>
      </div>

      {/* Navy Rider Summary Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#123261] p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <InitialsAvatar
              name={currentUser?.fullName || editName || 'Alex Santos'}
              color="#2563eb"
              size="lg"
              online
            />
            <div className="min-w-0">
              <div className="truncate text-base font-bold">{currentUser?.fullName || editName}</div>
              <div className="mt-0.5 truncate text-xs text-blue-100/85">
                {currentUser?.email || 'passenger@buktramco.ph'}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] font-semibold text-blue-100">
                <ShieldCheck size={11} />
                <span>Verified Rider · {currentUser?.phone || 'Phone linked'}</span>
              </div>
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
      </div>

      {/* Always-visible App Version & Check Update card */}
      <UpdateAppCard variant="card" />

      {/* 3-Tab Switcher to keep Account uncluttered */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
        {ACCOUNT_TABS.map(({ id, label, icon: Icon }) => {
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

      {section === 'profile' && (
        <div className="space-y-3">
          <form onSubmit={onSaveProfile} className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="text-sm font-bold text-[#0b1f3a]">Personal Details</div>
            <div>
              <Label className="text-[11px] font-semibold text-slate-600">Full Name</Label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} className="mt-1 h-9.5 text-xs font-medium" required />
            </div>
            <div>
              <Label className="text-[11px] font-semibold text-slate-600">Mobile Number</Label>
              <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="0917-000-0000" className="mt-1 h-9.5 text-xs font-medium" />
            </div>
            <Button type="submit" size="sm" className="h-9.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold hover:bg-[#1d4ed8]">
              Save Profile Changes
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
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#0b1f3a]">
              <MapPin size={14} className="text-[#2563eb]" />
              <span>Service Coverage Areas</span>
            </div>
            <div className="space-y-2">
              {serviceAreas.map(area => (
                <div key={area.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
                  <div>
                    <div className="font-bold text-[#0b1f3a]">{area.name}</div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      Base ₱{area.baseFarePhp ?? area.baseFlagdownPhp ?? 45} + ₱{area.perKmPhp ?? 14}/km
                    </div>
                  </div>
                  <StatusBadge status={area.authorityStatus || area.status || 'pilot_active'} className="px-2 py-0.5 text-[9.5px] font-semibold" />
                </div>
              ))}
            </div>
          </div>

          <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
        </div>
      )}
    </section>
  );
}
