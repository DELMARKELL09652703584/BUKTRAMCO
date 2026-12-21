import React from 'react';
import {
  ArrowRight, KeyRound, Lock, Mail, Phone, User,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField, PrivacyConsentCheck } from '@/user/components/AuthFields.jsx';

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
  const passReady = regPass.length >= 8;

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
    <div className="ev-access">
      <div className="space-y-5">
        <div>
          <h1>{mode === 'forgot' ? 'Reset password' : mode === 'register' ? 'Create an account' : 'Welcome back'}</h1>
          <p>{mode === 'login' ? 'Sign in to book and manage your rides.' : mode === 'register' ? 'Enter your details to start booking rides.' : 'Use the email linked to your account.'}</p>
        </div>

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
                hint={passReady ? '8+ chars ✓' : 'Min. 8 characters'}
                icon={Lock}
                type="password"
                minLength={8} maxLength={128}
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

        {mode !== 'forgot' && <div className="ev-prompt">{mode === 'register' ? 'Already have an account?' : 'New to BUKTRAMCO?'}{' '}
          <button className="ev-link" type="button" onClick={() => setAuthMode(mode === 'register' ? 'login' : 'register')}>{mode === 'register' ? 'Sign in' : 'Create account'}</button></div>}
        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
      </div>
    </div>
  );
}
