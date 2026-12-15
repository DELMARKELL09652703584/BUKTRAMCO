import React from 'react';
import { Lock, LogIn, LogOut, Mail, Phone, Sparkles, User, UserPlus } from 'lucide-react';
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
import { AuthField, PrivacyConsentCheck } from '@/user/components/AuthFields.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Passenger Account page providing profile updates, credential login,
 * registration with RA 10173 consent, and pilot corridor coverage.
 */
export default function UserAccountPage({
  currentUser,
  passengerTrips = [],
  serviceAreas,
  governance,
  authMode,
  setAuthMode,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  onSaveProfile,
  loginEmail,
  setLoginEmail,
  loginPass,
  setLoginPass,
  onLogin,
  regName,
  setRegName,
  regEmail,
  setRegEmail,
  regPhone,
  setRegPhone,
  regPass,
  setRegPass,
  regConsent,
  setRegConsent,
  onRegister,
  onLogout,
}) {
  return (
    <section className="space-y-3">
      <div>
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">ACCOUNT & AUTH</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Passenger Account</h2>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-950/[0.08] bg-white p-1 shadow-xs">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'login', label: 'Sign In', icon: LogIn },
          { id: 'register', label: 'Register', icon: UserPlus },
        ].map(m => {
          const Icon = m.icon;
          const active = authMode === m.id;
          return (
            <button
              type="button"
              key={m.id}
              onClick={() => setAuthMode(m.id)}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer',
                active ? 'bg-[#184a3a] text-white shadow-xs' : 'text-[#55756c] hover:bg-[#f0f7f4]',
              )}
            >
              <Icon size={12} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {authMode === 'profile' && (
        <>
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
        </>
      )}

      {authMode === 'login' && (
        <form onSubmit={onLogin} className="space-y-3.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4.5 shadow-xs">
          <div>
            <div className="text-sm font-extrabold text-[#12332c]">Passenger Sign In</div>
            <p className="text-[11px] text-[#6d8c83]">Sign in to sync ride requests and receipts.</p>
          </div>
          <AuthField
            id="acct-login-email"
            label="Email Address"
            icon={Mail}
            type="email"
            value={loginEmail}
            onChange={e => setLoginEmail(e.target.value)}
            placeholder="name@example.ph"
            required
          />
          <AuthField
            id="acct-login-pass"
            label="Password"
            icon={Lock}
            type="password"
            value={loginPass}
            onChange={e => setLoginPass(e.target.value)}
            placeholder="Enter password"
            required
          />
          <Button type="submit" className="user-cta-gradient h-10.5 w-full rounded-xl text-xs font-extrabold">
            Sign in as Passenger
          </Button>
        </form>
      )}

      {authMode === 'register' && (
        <form onSubmit={onRegister} className="space-y-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-4.5 shadow-xs">
          <div>
            <div className="text-sm font-extrabold text-[#12332c]">Create Passenger Account</div>
            <p className="text-[11px] text-[#6d8c83]">Register for Bukidnon EV Taxi corridor rides.</p>
          </div>
          <AuthField
            id="acct-reg-name"
            label="Full Name"
            icon={User}
            value={regName}
            onChange={e => setRegName(e.target.value)}
            placeholder="Juan Dela Cruz"
            required
          />
          <AuthField
            id="acct-reg-email"
            label="Email Address"
            icon={Mail}
            type="email"
            value={regEmail}
            onChange={e => setRegEmail(e.target.value)}
            placeholder="juan@example.ph"
            required
          />
          <AuthField
            id="acct-reg-phone"
            label="Mobile Number"
            icon={Phone}
            type="tel"
            value={regPhone}
            onChange={e => setRegPhone(e.target.value)}
            placeholder="0917 123 4567"
            required
          />
          <AuthField
            id="acct-reg-pass"
            label="Password"
            hint="Min. 6 characters"
            icon={Lock}
            type="password"
            minLength={6}
            value={regPass}
            onChange={e => setRegPass(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
          <PrivacyConsentCheck
            id="acct-reg-consent"
            checked={regConsent}
            onChange={e => setRegConsent(e.target.checked)}
          />
          <Button type="submit" className="user-cta-gradient h-10.5 w-full rounded-xl text-xs font-extrabold">
            Create Passenger Account
          </Button>
        </form>
      )}
    </section>
  );
}
