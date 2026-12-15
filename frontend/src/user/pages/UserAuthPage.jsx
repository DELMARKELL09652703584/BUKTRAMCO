import React from 'react';
import {
  ArrowRight, Car, KeyRound, Lock, Mail, Phone, ShieldCheck, User, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField, PrivacyConsentCheck } from '@/user/components/AuthFields.jsx';

/**
 * Clean, balanced, responsive Sign In & Register screen for Riders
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
      setOtpNote('Enter your email address first before requesting OTP.');
      return;
    }
    setOtpBusy(true);
    setOtpNote('');
    try {
      const res = await requestRegistrationOtp({ email: regEmail, phone: regPhone });
      setOtpRequested(Boolean(res?.otpRequired));
      setOtpNote(res?.message || 'Verification status updated.');
    } catch (err) {
      setOtpNote(err.message);
    } finally {
      setOtpBusy(false);
    }
  }

  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-[400px] flex-col justify-center py-2">
      {/* Subtle atmospheric glow on light surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-2 h-36 w-64 -translate-x-1/2 rounded-full bg-emerald-200/35 blur-3xl"
      />

      <div className="relative space-y-4">
        {/* Clean Light Brand Header (no heavy box banner) */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1b5a45] to-[#0f362a] text-white shadow-[0_10px_24px_-6px_rgba(24,74,58,0.45)] ring-4 ring-white">
            <Zap size={21} fill="currentColor" className="text-emerald-200" />
          </div>
          <h1 className="mt-3 text-[20px] font-extrabold tracking-tight text-[#102924]">
            {mode === 'login' ? 'Sign in to BUKTRAMCO' : mode === 'forgot' ? 'Reset Password' : 'Create Rider Account'}
          </h1>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#5c7d73]">
            {mode === 'login'
              ? 'Rider & Driver Portal · Valencia & Malaybalay EV Taxi'
              : mode === 'forgot'
                ? 'Verify your registered email with a 6-digit reset code'
                : 'Book clean electric taxis and track verified receipts'}
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 shadow-xs"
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
            className="space-y-4 rounded-3xl border border-emerald-950/[0.07] bg-white p-5 shadow-[0_14px_34px_-12px_rgba(15,42,42,0.1)] sm:p-6"
          >
            <div className="space-y-3.5">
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
                hint={
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="font-bold text-[#184a3a] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                }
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
              className="user-cta-gradient h-12 w-full gap-2 rounded-2xl text-[13.5px] font-extrabold shadow-[0_10px_22px_-8px_rgba(24,74,58,0.45)] transition hover:brightness-105 active:scale-[0.99]"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight size={16} />
            </Button>

            <div className="flex items-center gap-2.5 rounded-2xl border border-[#dfece6] bg-[#f6faf8] p-3 text-[11px] leading-snug text-[#42665b]">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e4f2eb] text-[#184a3a]">
                <Car size={15} />
              </div>
              <div>
                <div className="font-extrabold text-[#144736]">Cooperative Drivers</div>
                <div className="text-[10.5px] text-[#587c71]">Sign in directly with credentials issued by Admin.</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-1 border-t border-emerald-950/[0.06] pt-3.5 text-xs font-medium text-[#5c7c73]">
              <span>New passenger?</span>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className="font-extrabold text-[#184a3a] underline-offset-4 hover:underline cursor-pointer"
              >
                Register free account
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={onRegister}
            className="space-y-3.5 rounded-3xl border border-emerald-950/[0.07] bg-white p-5 shadow-[0_14px_34px_-12px_rgba(15,42,42,0.1)] sm:p-6"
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

              <div className="space-y-2 rounded-2xl border border-[#dfece6] bg-[#f7faf9] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#1d4239]">
                    Verification {otpProviderConfigured ? '(OTP Required)' : '(SMS/Email Gateway Ready)'}
                  </span>
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={handleSendOtp}
                    className="rounded-lg bg-[#e4f2eb] px-2.5 py-1 text-[10.5px] font-extrabold text-[#184a3a] hover:bg-[#d5ece0] cursor-pointer"
                  >
                    {otpBusy ? 'Sending...' : 'Send OTP Code'}
                  </button>
                </div>
                {otpRequested && (
                  <AuthField
                    id="user-reg-otp"
                    label="6-Digit OTP Code"
                    icon={KeyRound}
                    value={regOtp}
                    onChange={e => setRegOtp?.(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    required
                  />
                )}
                {otpNote && <p className="text-[10.5px] font-medium text-[#3b6659]">{otpNote}</p>}
              </div>
            </div>

            <PrivacyConsentCheck
              id="user-reg-consent"
              checked={regConsent}
              onChange={e => setRegConsent(e.target.checked)}
            />

            <Button
              type="submit"
              disabled={submitting}
              className="user-cta-gradient h-12 w-full gap-2 rounded-2xl text-[13.5px] font-extrabold shadow-[0_10px_22px_-8px_rgba(24,74,58,0.45)] transition hover:brightness-105 active:scale-[0.99]"
            >
              <span>{submitting ? 'Creating Account...' : 'Create Passenger Account'}</span>
              <ArrowRight size={16} />
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-medium text-[#608077]">
              <ShieldCheck size={12} className="text-[#184a3a]" />
              <span>Driver accounts are provisioned by BUKTRAMCO Admin</span>
            </div>

            <div className="flex items-center justify-center gap-1 border-t border-emerald-950/[0.06] pt-3 text-xs font-medium text-[#5c7c73]">
              <span>Already registered?</span>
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

        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
      </div>
    </div>
  );
}
