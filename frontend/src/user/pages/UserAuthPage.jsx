import React from 'react';
import { Eye, EyeOff, LogIn, ShieldCheck, Sparkles, UserPlus, Zap } from 'lucide-react';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Dedicated mobile onboarding screen for User / Client Sign In and Account Registration
 * backed by Node.js JWT auth & Supabase app_users persistence.
 */
export default function UserAuthPage({
  authMode,
  setAuthMode,
  loginEmail,
  setLoginEmail,
  loginPass,
  setLoginPass,
  onLogin,
  onDemoLogin,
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
  const [showLoginPass, setShowLoginPass] = React.useState(false);
  const [showRegPass, setShowRegPass] = React.useState(false);
  const mode = authMode === 'register' ? 'register' : 'login';

  return (
    <div className="flex min-h-full flex-col justify-between space-y-4 pb-2">
      <div className="space-y-4">
        {/* Welcome Hero Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#195340] via-[#154535] to-[#0f3328] p-4 text-white shadow-md shadow-emerald-950/15">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-[0.16em] text-emerald-100">
            <Zap size={10} fill="currentColor" />
            <span>BUKTRAMCO EV TAXI</span>
          </div>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Welcome to BUKTRAMCO' : 'Create Rider Account'}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
            {mode === 'login'
              ? 'Sign in with your Passenger account or your Admin-issued Driver email and password.'
              : 'Riders can register below. Driver accounts are issued directly by BUKTRAMCO Admin.'}
          </p>
        </div>

        {/* Segmented Sign In / Register Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-emerald-950/[0.08] bg-white p-1 shadow-xs">
          {[
            { id: 'login', label: 'Sign In', icon: LogIn },
            { id: 'register', label: 'Register', icon: UserPlus },
          ].map(item => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setAuthMode(item.id)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer',
                  active ? 'bg-[#184a3a] text-white shadow-xs' : 'text-[#55756c] hover:bg-[#f0f7f4]',
                )}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {errorMessage}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={onLogin} className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-xs">
            <div>
              <Label htmlFor="user-login-email" className="text-[11px] font-bold text-[#527369]">Email Address</Label>
              <Input
                id="user-login-email"
                type="email"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="Enter your email address"
                className="mt-1 h-10 text-xs"
                required
              />
            </div>

            <div>
              <Label htmlFor="user-login-pass" className="text-[11px] font-bold text-[#527369]">Password</Label>
              <div className="relative mt-1">
                <Input
                  id="user-login-pass"
                  type={showLoginPass ? 'text' : 'password'}
                  value={loginPass}
                  onChange={e => setLoginPass(e.target.value)}
                  placeholder="Enter your password"
                  className="h-10 pr-9 text-xs"
                  required
                />
                <button
                  type="button"
                  aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowLoginPass(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6d8c83] hover:text-[#184a3a] cursor-pointer"
                >
                  {showLoginPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="user-cta-gradient h-11 w-full rounded-xl text-xs font-extrabold"
            >
              <LogIn size={14} /> {submitting ? 'Signing in...' : 'Sign In'}
            </Button>

            <p className="rounded-xl bg-[#f4f8f6] px-3 py-2 text-[10.5px] leading-relaxed text-[#4d6e64]">
              <strong>Drivers:</strong> Sign in directly using the email and password created for you by BUKTRAMCO Admin.
            </p>

            <div className="flex items-center gap-2 pt-0.5 text-[10px] font-semibold text-[#78928a]">
              <span className="h-px flex-1 bg-[#e3ece8]" />
              <span>OR DEMO PREVIEW</span>
              <span className="h-px flex-1 bg-[#e3ece8]" />
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onDemoLogin}
              className="h-10 w-full rounded-xl border-[#d4e4dd] bg-[#f7fbf9] text-xs font-bold text-[#144736] hover:bg-[#e8f4ee]"
            >
              <Sparkles size={14} /> Continue as Demo Rider (Alex)
            </Button>
          </form>
        ) : (
          <form onSubmit={onRegister} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-xs">
            <div>
              <Label htmlFor="user-reg-name" className="text-[11px] font-bold text-[#527369]">Full Name</Label>
              <Input
                id="user-reg-name"
                value={regName}
                onChange={e => setRegName(e.target.value)}
                placeholder="Juan Dela Cruz"
                className="mt-1 h-9.5 text-xs"
                required
              />
            </div>

            <div>
              <Label htmlFor="user-reg-email" className="text-[11px] font-bold text-[#527369]">Email Address</Label>
              <Input
                id="user-reg-email"
                type="email"
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                placeholder="juan@example.ph"
                className="mt-1 h-9.5 text-xs"
                required
              />
            </div>

            <div>
              <Label htmlFor="user-reg-phone" className="text-[11px] font-bold text-[#527369]">Mobile Phone</Label>
              <Input
                id="user-reg-phone"
                type="tel"
                value={regPhone}
                onChange={e => setRegPhone(e.target.value)}
                placeholder="09171234567"
                className="mt-1 h-9.5 text-xs"
                required
              />
            </div>

            <div>
              <Label htmlFor="user-reg-pass" className="text-[11px] font-bold text-[#527369]">Password</Label>
              <div className="relative mt-1">
                <Input
                  id="user-reg-pass"
                  type={showRegPass ? 'text' : 'password'}
                  minLength={6}
                  value={regPass}
                  onChange={e => setRegPass(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-9.5 pr-9 text-xs"
                  required
                />
                <button
                  type="button"
                  aria-label={showRegPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowRegPass(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6d8c83] hover:text-[#184a3a] cursor-pointer"
                >
                  {showRegPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2 rounded-xl bg-[#f4f8f6] p-2.5 text-[10.5px] font-medium text-[#4a6d63] cursor-pointer">
              <input type="checkbox" checked={regConsent} onChange={e => setRegConsent(e.target.checked)} className="mt-0.5" required />
              <span>I consent to limited trip &amp; contact data collection under RA 10173 (Data Privacy Act).</span>
            </label>

            <Button
              type="submit"
              disabled={submitting}
              className="user-cta-gradient h-11 w-full rounded-xl text-xs font-extrabold"
            >
              <UserPlus size={14} /> {submitting ? 'Creating Account...' : 'Create Passenger Account'}
            </Button>
          </form>
        )}
      </div>

      <div className="space-y-3 pt-1">
        <InstallAppBanner appLabel="BUKTRAMCO EV Taxi" />
        <div className="flex items-center justify-center gap-1.5 px-2 text-center text-[10.5px] font-medium text-[#6d8c83]">
          <ShieldCheck size={13} className="shrink-0 text-[#184a3a]" />
          <span>Accounts &amp; bookings are saved securely to BUKTRAMCO cloud database.</span>
        </div>
      </div>
    </div>
  );
}
