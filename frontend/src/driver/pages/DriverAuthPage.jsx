import React, { useState } from 'react';
import { ArrowRight, Car, Lock, Mail, Navigation } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField } from '@/user/components/AuthFields.jsx';

/**
 * Clean Driver Portal Sign-In & Password Recovery view shown whenever `/driver`
 * is opened while unauthenticated, preventing blank states and giving drivers
 * one-tap navigation back to passenger booking.
 */
export default function DriverAuthPage() {
  const { loginWithCredentials, setWorkspace, pushToast } = useApp();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      await loginWithCredentials(email, password, true, ['driver']);
      setPassword('');
    } catch (err) {
      setErrorMessage(err.message || 'Sign in failed.');
      pushToast(err.message || 'Sign in failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[390px] flex-col justify-center py-3">
      <div className="space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0b1f3a] text-white shadow-md shadow-slate-900/15">
            <Car size={21} strokeWidth={2.2} />
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-[#0b1f3a]">
            {mode === 'forgot' ? 'Reset driver password' : 'Driver Portal'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'forgot'
              ? 'Verify your registered driver email to reset access'
              : 'Sign in with your Admin-issued BUKTRAMCO Driver account'}
          </p>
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
            initialEmail={email}
            onBackToLogin={() => setMode('login')}
            onCompleted={nextEmail => setEmail(nextEmail)}
          />
        ) : (
          <form
            onSubmit={handleLogin}
            className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
            <div className="space-y-3.5">
              <AuthField
                id="driver-login-email"
                label="Driver Email"
                icon={Mail}
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="driver@buktramco.ph"
                autoComplete="email"
                required
              />

              <AuthField
                id="driver-login-pass"
                label="Password"
                hint={
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setMode('forgot');
                    }}
                    className="font-semibold text-[#2563eb] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                }
                icon={Lock}
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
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
              <span>{submitting ? 'Signing in...' : 'Sign in as Driver'}</span>
              <ArrowRight size={16} />
            </Button>

            <button
              type="button"
              onClick={() => setWorkspace('user')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0b1f3a] transition hover:bg-slate-100 cursor-pointer"
            >
              <Navigation size={13} className="text-[#2563eb]" />
              <span>Passenger? Book an EV Taxi instead</span>
            </button>
          </form>
        )}

        <InstallAppBanner appLabel="BUKTRAMCO Driver" />
        <UpdateAppCard variant="card" />
      </div>
    </div>
  );
}
