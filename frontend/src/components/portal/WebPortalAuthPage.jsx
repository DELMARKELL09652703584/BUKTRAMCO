import React, { useState } from 'react';
import { ArrowRight, BatteryCharging, Building2, Lock, Mail, MapPinned, Radio, ShieldCheck, Zap } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, PasswordInput } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

const PORTAL_META = {
  admin: {
    eyebrow: 'Bukidnon Transport Cooperative',
    title: 'Management & Operations Portal',
    subtitle: 'Manage EV fleets, drivers, schedules, remittances, and cooperative governance in one place.',
    heading: 'Sign in to Admin',
    hint: 'Enter your work email and password to open your dashboard.',
    expectedWorkspaces: ['admin-client', 'dispatch'],
    defaultEmail: 'admin@buktramco.ph',
    icon: Building2,
  },
  dispatch: {
    eyebrow: 'Bukidnon Transport Cooperative',
    title: 'Live Fleet Dispatch Console',
    subtitle: 'Monitor Valencia–Malaybalay routes, assign range-verified EV units, and track bookings in real time.',
    heading: 'Sign in to Dispatch',
    hint: 'Enter your Dispatcher or Cooperative Admin credentials to access the live board.',
    expectedWorkspaces: ['admin-client', 'dispatch'],
    defaultEmail: 'dsaro-ay@aclcbukidnon.com',
    icon: Radio,
  },
};

const HIGHLIGHTS = [
  { icon: MapPinned, title: 'Live Corridor Tracking', desc: 'Monitor active EV taxis along Sayre Highway.' },
  { icon: BatteryCharging, title: 'Smart Range Dispatch', desc: 'Auto-match trips only to units with safe charge.' },
  { icon: ShieldCheck, title: 'Verified Records', desc: 'Clear remittances, driver accounts, and audit logs.' },
];

/**
 * Split-screen enterprise Sign In portal for BUKTRAMCO Admin and Dispatch teams.
 */
export default function WebPortalAuthPage({ surface = 'admin' }) {
  const { loginWithCredentials } = useApp();
  const meta = surface === 'dispatch' ? PORTAL_META.dispatch : PORTAL_META.admin;
  const PortalIcon = meta.icon;

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMessage('');
    setBusy(true);
    try {
      await loginWithCredentials(email, password, true, meta.expectedWorkspaces);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-56px)] items-center justify-center bg-[#f4f7fc] px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-[940px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-15px_rgba(11,31,58,0.14)] lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Deep Navy Brand Showcase (Slide 5) */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0b1f3a] via-[#102c52] to-[#08172d] p-10 text-white lg:flex">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#2563eb]/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />

          <div className="relative space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100 backdrop-blur-sm">
              <Zap size={13} className="text-[#60a5fa]" fill="currentColor" />
              <span>{meta.eyebrow}</span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
                {meta.title}
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="relative my-8 space-y-4">
            {HIGHLIGHTS.map(item => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-xs">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563eb]/25 text-[#93c5fd]">
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-white">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-300">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
            <span>BUKTRAMCO EV Taxi Platform</span>
            <span>Valencia · Malaybalay</span>
          </div>
        </div>

        {/* Right Minimal Sign-In Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          {mode === 'forgot' ? (
            <ForgotPasswordPanel
              initialEmail={email}
              onBackToLogin={() => { setErrorMessage(''); setMode('login'); }}
              onCompleted={resetEmail => setEmail(resetEmail)}
            />
          ) : (
            <div className="mx-auto w-full max-w-[360px] space-y-6">
              <div className="space-y-2">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#2563eb] lg:hidden">
                  <PortalIcon size={20} />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0b1f3a]">{meta.heading}</h2>
                <p className="text-xs leading-relaxed text-slate-500">{meta.hint}</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {errorMessage && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {errorMessage}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="portal-email" className="text-xs font-semibold text-[#0b1f3a]">Work Email</Label>
                  <div className="relative">
                    <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="portal-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder={meta.defaultEmail}
                      autoComplete="email"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 focus-visible:bg-white"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="portal-password" className="text-xs font-semibold text-[#0b1f3a]">Password</Label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput
                    id="portal-password"
                    icon={Lock}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="h-11 rounded-xl border-slate-200 bg-slate-50/70 focus-within:bg-white"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={busy}
                  className="h-11 w-full gap-2 rounded-xl bg-[#2563eb] text-sm font-semibold text-white shadow-xs hover:bg-[#1d4ed8]"
                >
                  <span>{busy ? 'Signing in...' : 'Sign in'}</span>
                  <ArrowRight size={15} />
                </Button>
              </form>

              <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                <ShieldCheck size={13} className="text-[#2563eb]" />
                <span>Authorized BUKTRAMCO staff portal</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
