import React, { useState } from 'react';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { AuthField } from '@/user/components/AuthFields.jsx';

/**
 * Clean Driver Portal Sign-In & Password Recovery view shown whenever `/driver`
 * is opened while unauthenticated, preventing blank states and giving drivers
 * one-tap navigation back to passenger booking.
 */
export default function DriverAuthPage() {
  const { loginWithCredentials, pushToast } = useApp();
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
    <div className="ev-access">
      <div className="space-y-5">
        <div>
          <h1>{mode === 'forgot' ? 'Reset password' : 'Driver sign in'}</h1>
          <p>Use the account issued by your cooperative.</p>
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
                label="Driver email"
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


          </form>
        )}

        <InstallAppBanner appLabel="BUKTRAMCO Driver" />

      </div>
    </div>
  );
}
