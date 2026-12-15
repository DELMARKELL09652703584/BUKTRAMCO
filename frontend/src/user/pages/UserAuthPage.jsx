import React from 'react';
import {
  ArrowRight, Car, Lock, LogIn, Mail, Navigation, Phone, User, UserPlus, Zap,
} from 'lucide-react';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField, PrivacyConsentCheck } from '@/user/components/AuthFields.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Modern, responsive Sign In & Register experience for User/Client Riders
 * and Admin-provisioned Cooperative Drivers.
 */
export default function UserAuthPage({
  authMode,
  setAuthMode,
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
  submitting = false,
  errorMessage = '',
}) {
  const mode = authMode === 'register' ? 'register' : 'login';
  const passReady = regPass.length >= 6;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[410px] flex-col justify-between space-y-4 pb-3">
      <div className="space-y-3.5">
        {/* Atmospheric Brand Hero Banner */}
        <div className="relative overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-[#1a5743] via-[#134234] to-[#0a261e] p-5 text-white shadow-[0_14px_30px_-10px_rgba(16,52,41,0.42)]">
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-emerald-300/15 blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-teal-300/10 blur-xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-[0.15em] text-emerald-100 backdrop-blur-xs">
              <Zap size={10} fill="currentColor" className="text-emerald-300" />
              <span>BUKTRAMCO EV TAXI</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold tracking-[0.12em] text-emerald-200/85">
              <Navigation size={10} />
              <span>VALENCIA ↔ MALAYBALAY</span>
            </span>
          </div>

          <h1 className="relative mt-3 text-[21px] font-extrabold leading-tight tracking-tight text-white">
            {mode === 'login' ? 'Welcome back' : 'Create Rider Account'}
          </h1>
          <p className="relative mt-1 text-[12px] leading-relaxed text-emerald-100/85">
            {mode === 'login'
              ? 'Sign in with your Rider account or Admin-issued Driver credentials.'
              : 'Book clean electric taxis, schedule rides, and track verified receipts.'}
          </p>
        </div>

        {/* Tactile Segmented Auth Switcher */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-emerald-950/[0.06] bg-[#e6efeb] p-1"
        >
          {[
            { id: 'login', label: 'Sign In', icon: LogIn },
            { id: 'register', label: 'Register', icon: UserPlus },
          ].map(item => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                key={item.id}
                onClick={() => setAuthMode(item.id)}
                className={cn(
                  'flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer',
                  active
                    ? 'bg-white text-[#12332c] shadow-[0_2px_10px_-2px_rgba(15,42,42,0.14)] ring-1 ring-emerald-950/[0.05]'
                    : 'text-[#4c6f65] hover:text-[#12332c]',
                )}
              >
                <Icon size={14} className={active ? 'text-[#184a3a]' : ''} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 shadow-xs"
          >
            {errorMessage}
          </div>
        )}

        {mode === 'login' ? (
          <form
            onSubmit={onLogin}
            className="space-y-4 rounded-[1.25rem] border border-emerald-950/[0.07] bg-white p-4.5 shadow-[0_10px_30px_-10px_rgba(15,42,42,0.08)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-emerald-950/[0.06] pb-3">
              <div>
                <h2 className="text-[15px] font-extrabold text-[#102924]">Account Credentials</h2>
                <p className="text-[11px] font-medium text-[#608077]">Enter your registered email and password</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#edf6f2] px-2.5 py-1 text-[10px] font-extrabold text-[#184a3a]">
                Rider · Driver
              </span>
            </div>

            <div className="space-y-3">
              <AuthField
                id="user-login-email"
                label="Email Address"
                icon={Mail}
                type="email"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="name@example.ph"
                autoComplete="email"
                required
              />

              <AuthField
                id="user-login-pass"
                label="Password"
                icon={Lock}
                type="password"
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="user-cta-gradient h-11 w-full gap-2 rounded-xl text-[13px] font-extrabold shadow-md shadow-emerald-950/15 transition active:scale-[0.99]"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight size={15} />
            </Button>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#dfece6] bg-[#f5faf7] p-3 text-[11px] leading-relaxed text-[#42665b]">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#e2f1ea] text-[#184a3a]">
                <Car size={13} />
              </div>
              <span>
                <strong className="font-bold text-[#144736]">Cooperative Drivers:</strong> Sign in directly using the email and password issued by BUKTRAMCO Admin.
              </span>
            </div>

            <div className="border-t border-emerald-950/[0.06] pt-3 text-center text-[11.5px] font-medium text-[#5c7c73]">
              New rider?{' '}
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className="font-extrabold text-[#184a3a] underline-offset-4 hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={onRegister}
            className="space-y-4 rounded-[1.25rem] border border-emerald-950/[0.07] bg-white p-4.5 shadow-[0_10px_30px_-10px_rgba(15,42,42,0.08)] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-emerald-950/[0.06] pb-3">
              <div>
                <h2 className="text-[15px] font-extrabold text-[#102924]">Passenger Registration</h2>
                <p className="text-[11px] font-medium text-[#608077]">Driver accounts are issued by Admin</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#edf6f2] px-2.5 py-1 text-[10px] font-extrabold text-[#184a3a]">
                Free Account
              </span>
            </div>

            <div className="space-y-3">
              <AuthField
                id="user-reg-name"
                label="Full Name"
                icon={User}
                value={regName}
                onChange={e => setRegName(e.target.value)}
                placeholder="Juan Dela Cruz"
                autoComplete="name"
                required
              />

              <AuthField
                id="user-reg-email"
                label="Email Address"
                icon={Mail}
                type="email"
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                placeholder="juan@example.ph"
                autoComplete="email"
                required
              />

              <AuthField
                id="user-reg-phone"
                label="Mobile Number"
                icon={Phone}
                type="tel"
                value={regPhone}
                onChange={e => setRegPhone(e.target.value)}
                placeholder="0917 123 4567"
                autoComplete="tel"
                required
              />

              <AuthField
                id="user-reg-pass"
                label="Password"
                hint={passReady ? '6+ chars ✓' : 'Min. 6 characters'}
                icon={Lock}
                type="password"
                minLength={6}
                value={regPass}
                onChange={e => setRegPass(e.target.value)}
                placeholder="Create a strong password"
                autoComplete="new-password"
                required
              />
            </div>

            <PrivacyConsentCheck
              id="user-reg-consent"
              checked={regConsent}
              onChange={e => setRegConsent(e.target.checked)}
            />

            <Button
              type="submit"
              disabled={submitting}
              className="user-cta-gradient h-11 w-full gap-2 rounded-xl text-[13px] font-extrabold shadow-md shadow-emerald-950/15 transition active:scale-[0.99]"
            >
              <span>{submitting ? 'Creating Account...' : 'Create Passenger Account'}</span>
              <ArrowRight size={15} />
            </Button>

            <div className="border-t border-emerald-950/[0.06] pt-3 text-center text-[11.5px] font-medium text-[#5c7c73]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="font-extrabold text-[#184a3a] underline-offset-4 hover:underline cursor-pointer"
              >
                Sign in instead
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-1">
        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
      </div>
    </div>
  );
}
