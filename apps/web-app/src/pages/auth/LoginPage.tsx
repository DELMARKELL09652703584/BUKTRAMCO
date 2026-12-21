import React, { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useApp } from '@/app/context';
import { AuthSplitShell } from '@/components/auth/AuthSplitShell';
import ForgotPasswordPanel from '@/pages/auth/ForgotPasswordPage';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, PasswordInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PORTAL_META = {
  admin: {
    headline: (
      <>
        BUKTRAMCO Electric Taxi
        <br />
        Operations Portal
      </>
    ),
    subtitle: 'Manage EV units, driver shifts, bookings, and daily remittances across Valencia and Malaybalay.',
    formTitle: 'Sign in',
    formSubtitle: 'Please sign in to your BUKTRAMCO account.',
    expectedWorkspaces: ['admin-client', 'dispatch'],
    defaultEmail: 'e.g., admin@buktramco.ph',
  },
  dispatch: {
    headline: (
      <>
        BUKTRAMCO Electric Taxi
        <br />
        Live Dispatch
      </>
    ),
    subtitle: 'Track Sayre Highway routes, assign range-verified EV units, and monitor trips in real time.',
    formTitle: 'Dispatch sign in',
    formSubtitle: 'Please sign in to your BUKTRAMCO Dispatch account.',
    expectedWorkspaces: ['admin-client', 'dispatch'],
    defaultEmail: 'e.g., dsaro-ay@aclcbukidnon.com',
  },
};

export default function WebPortalAuthPage({ surface = 'admin' }: { surface?: string }) {
  const { loginWithCredentials } = useApp();
  const meta = surface === 'dispatch' ? PORTAL_META.dispatch : PORTAL_META.admin;

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [hasFlipped, setHasFlipped] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCount, setErrorCount] = useState(0);

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      await loginWithCredentials(email, password, keepSignedIn, meta.expectedWorkspaces);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Invalid email or password.');
      setErrorCount(c => c + 1);
    } finally {
      setLoading(false);
    }
  }

  const cardAnimClass = !hasFlipped
    ? 'auth-fade-up'
    : mode === 'forgot'
      ? 'auth-flip-forward'
      : 'auth-flip-back';

  function openForgot() {
    setErrorMessage('');
    setHasFlipped(true);
    setMode('forgot');
  }

  function backToLogin() {
    setErrorMessage('');
    setHasFlipped(true);
    setMode('login');
  }

  return (
    <AuthSplitShell
      headline={meta.headline}
      subtitle={meta.subtitle}
      cardKey={mode}
      cardAnimClass={cardAnimClass}
    >
      {mode === 'forgot' ? (
        <ForgotPasswordPanel
          initialEmail={email}
          onBackToLogin={backToLogin}
          onCompleted={resetEmail => setEmail(resetEmail)}
        />
      ) : (
        <div className="space-y-6">
            {/* Heading */}
            <div className="space-y-1">
              <h2 className="text-[26px] font-bold tracking-[-0.02em] text-foreground">
                {meta.formTitle}
              </h2>
              <p className="text-sm text-muted-foreground">
                {meta.formSubtitle}
              </p>
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {errorMessage && (
                <Alert key={errorCount} variant="destructive" className="auth-error-shake items-center py-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <AlertDescription className="text-xs font-medium">{errorMessage}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="portal-email" className="text-xs font-semibold text-foreground">
                  Email Address
                </Label>
                <Input
                  id="portal-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={meta.defaultEmail}
                  className="h-11 rounded-xl border-input bg-white px-3.5 text-sm transition-colors hover:border-primary/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="portal-password" className="text-xs font-semibold text-foreground">
                    Password
                  </Label>
                  <Button
                    type="button"
                    variant="link"
                    onClick={openForgot}
                    className="h-auto p-0 text-xs font-medium text-muted-foreground hover:text-primary"
                  >
                    Forgot Password?
                  </Button>
                </div>
                <PasswordInput
                  id="portal-password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 rounded-xl border-input bg-white text-sm transition-colors hover:border-primary/60 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
                />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="keep-signed-in"
                  checked={keepSignedIn}
                  onCheckedChange={setKeepSignedIn}
                />
                <Label
                  htmlFor="keep-signed-in"
                  className="text-xs font-normal text-muted-foreground select-none cursor-pointer"
                >
                  Keep me signed in
                </Label>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition hover:bg-[#1f51cf] active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Your Account</span>
                )}
              </Button>
            </form>

            <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
              Bukidnon Transport Cooperative · Staff Portal
            </p>
          </div>
        )}
    </AuthSplitShell>
  );
}
