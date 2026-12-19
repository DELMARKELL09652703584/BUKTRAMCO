import React from 'react';
import {
  ArrowRight, Car, KeyRound, Lock, Mail, Navigation, Phone, User,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField, PrivacyConsentCheck } from '@/user/components/AuthFields.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Clean, uncluttered Mobile Sign In & Registration experience for Passengers
 * and Admin-provisioned BUKTRAMCO Drivers.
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
  regOtp,
  setRegOtp,
  regConsent,
  setRegConsent,
  onRegister,
  submitting = false,
  errorMessage = '',
}) {
  const { otpProviderConfigured, requestRegistrationOtp } = useApp();
  const [otpRequested, setOtpRequested] = React.useState(false);
  const [otpNote, setOtpNote] = React.useState('');
  const [otpBusy, setOtpBusy] = React.useState(false);
  const mode = authMode === 'register' ? 'register' : authMode === 'forgot' ? 'forgot' : 'login';
  const passReady = regPass.length >= 6;

  async function handleSendOtp() {
    if (!regEmail.trim()) {
      setOtpNote('Enter your email address first.');
      return;
    }
    setOtpBusy(true);
    setOtpNote('');
    try {
      const res = await requestRegistrationOtp({ email: regEmail, phone: regPhone });
      setOtpRequested(Boolean(res?.otpRequired));
      setOtpNote(res?.message || 'Verification ready.');
    } catch (err) {
      setOtpNote(err.message);
    } finally {
      setOtpBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[390px] flex-col justify-center py-3">
      <div className="space-y-5">
        {/* Clean Minimal Brand Hero */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563eb] text-white shadow-md shadow-blue-600/20">
            <Navigation size={20} strokeWidth={2.2} />
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#0b1f3a]">
            {mode === 'forgot' ? 'Reset password' : 'BUKTRAMCO EV Taxi'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'login'
              ? 'Book electric rides across Valencia & Malaybalay'
              : mode === 'forgot'
                ? 'Verify your registered email to reset access'
                : 'Create your free passenger account in seconds'}
          </p>
        </div>

        {/* Clean Top Sign In / Register Switcher */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
            {[
              { id: 'login', label: 'Sign in' },
              { id: 'register', label: 'Create account' },
            ].map(tab => {
              const active = mode === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setAuthMode(tab.id)}
                  className={cn(
                    'rounded-xl py-2 text-xs font-semibold transition cursor-pointer',
                    active
                      ? 'bg-[#2563eb] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0b1f3a]',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {errorMessage}
          </div>
        )}

        {mode === 'forgot' ? (
          <ForgotPasswordPanel
            initialEmail={loginEmail}
            onBackToLogin={() => setAuthMode('login')}
            onCompleted={email => setLoginEmail(email)}
          />
        ) : mode === 'login' ? (
          <form
            onSubmit={onLogin}
            className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
            <div className="space-y-3.5">
              <AuthField
                id="user-login-email"
                label="Email"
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
                hint={
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                }
                icon={Lock}
                type="password"
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="h-12 w-full gap-2 rounded-xl bg-[#2563eb] text-sm font-semibold text-white shadow-xs hover:bg-[#1d4ed8]"
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRight size={16} />
            </Button>

            <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              <Car size={15} className="shrink-0 text-[#2563eb]" />
              <span>Drivers can sign in using credentials issued by Admin.</span>
            </div>
          </form>
        ) : (
          <form
            onSubmit={onRegister}
            className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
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
                label="Email"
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
                placeholder="Create a password"
                autoComplete="new-password"
                required
              />

              {otpProviderConfigured && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">Email / SMS Verification</span>
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={handleSendOtp}
                      className="rounded-lg bg-[#eff6ff] px-2.5 py-1 text-xs font-semibold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
                    >
                      {otpBusy ? 'Sending...' : 'Send Code'}
                    </button>
                  </div>
                  {otpRequested && (
                    <AuthField
                      id="user-reg-otp"
                      label="6-Digit Code"
                      icon={KeyRound}
                      value={regOtp}
                      onChange={e => setRegOtp?.(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit OTP"
                      required
                    />
                  )}
                  {otpNote && <p className="text-[11px] text-slate-600">{otpNote}</p>}
                </div>
              )}
            </div>

            <PrivacyConsentCheck
              id="user-reg-consent"
              checked={regConsent}
              onChange={e => setRegConsent(e.target.checked)}
            />

            <Button
              type="submit"
              disabled={submitting}
              className="h-12 w-full gap-2 rounded-xl bg-[#2563eb] text-sm font-semibold text-white shadow-xs hover:bg-[#1d4ed8]"
            >
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight size={16} />
            </Button>
          </form>
        )}

        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
        <UpdateAppCard variant="card" />
      </div>
    </div>
  );
}
