import React from 'react';
import { LogOut, Sparkles } from 'lucide-react';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import NotificationAlertsCard from '@/components/mobile/NotificationAlertsCard.jsx';
import SupportRequestCard from '@/components/mobile/SupportRequestCard.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Passenger Account page providing profile updates, password changes,
 * notification preferences, customer support, and corridor coverage info.
 */
export default function UserAccountPage({
  currentUser,
  passengerTrips = [],
  serviceAreas,
  governance,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  onSaveProfile,
  onLogout,
}) {
  return (
    <section className="space-y-3">
      <div>
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">PASSENGER ACCOUNT</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">My Account &amp; Security</h2>
      </div>

      <div className="flex items-center gap-3.5 rounded-2xl bg-gradient-to-br from-[#195340] to-[#103429] p-4 text-white shadow-md shadow-emerald-950/15">
            <InitialsAvatar name={currentUser?.fullName || 'Alex Santos'} color="#257359" size="lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-extrabold">{currentUser?.fullName || 'Alex Santos'}</div>
              <div className="mt-0.5 truncate text-[11px] text-emerald-100/80">
                {currentUser?.email} · {currentUser?.phoneMasked || '+63 917 *** 9001'}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold">
                <Sparkles size={10} /> Verified BUKTRAMCO Rider
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/25 bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25 cursor-pointer"
              >
                <LogOut size={12} />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          <form onSubmit={onSaveProfile} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
            <div className="text-xs font-extrabold text-[#12332c]">Edit Profile Details</div>
            <div>
              <Label className="text-[10.5px] font-bold text-[#527369]">Full Name</Label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} className="mt-1 h-9 text-xs" />
            </div>
            <div>
              <Label className="text-[10.5px] font-bold text-[#527369]">Mobile Number (masked on receipts)</Label>
              <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="+63 917 000 0000" className="mt-1 h-9 text-xs" />
            </div>
            <Button type="submit" size="sm" className="h-9 w-full rounded-xl text-xs font-bold">
              Save Profile Changes
            </Button>
          </form>

          <ChangePasswordCard />

          <NotificationAlertsCard />

          <SupportRequestCard relatedBookings={passengerTrips} />

          <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
            <div className="font-extrabold text-[#12332c]">Service Coverage Area</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {serviceAreas.map(area => (
                <span key={area.id} className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfeae5] bg-[#f8fbfa] px-2.5 py-1 text-[10.5px] font-semibold text-[#214a40]">
                  {area.municipality}
                  <StatusBadge status={area.authorityStatus} className="px-1.5 py-0 text-[8.5px]" />
                </span>
              ))}
            </div>
            <p className="mt-2.5 rounded-lg bg-[#f4f8f6] px-2.5 py-1.5 text-[10px] font-medium text-[#5d7b72]">
              RA 10173 Data Privacy Protected · DPO: {governance.ra10173DpoContact}
            </p>
          </div>

          <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
          <UpdateAppCard variant="card" />
    </section>
  );
}
