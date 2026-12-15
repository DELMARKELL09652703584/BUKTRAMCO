import React, { useState } from 'react';
import { ArrowRight, Building2, Lock, Mail, Radio, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ForgotPasswordPanel from '@/components/mobile/ForgotPasswordPanel.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

const PORTAL_META = {
  admin: {
    badge: 'ADMIN & COOPERATIVE GOVERNANCE',
    title: 'BUKTRAMCO Admin Portal',
    subtitle: 'Sign in to manage fleet governance, cooperative finances, drivers, and system audits.',
    expectedWorkspace: 'admin-client',
    defaultEmail: 'techadmin@buktramco.ph',
    icon: Building2,
    demoRoles: [
      { label: 'Super Admin', role: 'super_admin' },
      { label: 'Management', role: 'management' },
      { label: 'Finance', role: 'finance' },
    ],
  },
  dispatch: {
    badge: 'LIVE OPERATIONS DISPATCH',
    title: 'BUKTRAMCO Dispatch Desk',
    subtitle: 'Sign in with dispatcher credentials to assign EV taxis and monitor live Bukidnon routes.',
    expectedWorkspace: 'dispatch',
    defaultEmail: 'dispatch@buktramco.ph',
    icon: Radio,
    demoRoles: [
      { label: 'Dispatch Operator', role: 'dispatch' },
    ],
  },
};

/**
 * Security Login Gate for Admin and Dispatch Web Portals.
 * Only displays quick demo preset buttons when backend ALLOW_DEMO_SWITCH=true.
 */
export default function WebPortalAuthPage({ surface = 'admin' }) {
  const { allowDemoSwitch, loginWithCredentials, loginDemoRole, storageMode } = useApp();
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
      await loginWithCredentials(email, password, true, [meta.expectedWorkspace]);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoEnter(role) {
    setErrorMessage('');
    setBusy(true);
    try {
      await loginDemoRole(role, meta.expectedWorkspace);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100dvh-76px)] items-center justify-center px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-10 h-56 w-96 -translate-x-1/2 rounded-full bg-emerald-200/35 blur-3xl"
      />

      <div className="relative w-full max-w-[440px] space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#195340] to-[#0f3328] text-white shadow-[0_14px_28px_-8px_rgba(15,42,42,0.4)] ring-4 ring-white">
            <PortalIcon size={24} />
          </div>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e6f3ed] px-3 py-1 text-[10px] font-extrabold tracking-[0.14em] text-[#144736]">
            <Zap size={11} className="text-emerald-600" />
            {meta.badge}
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#102924]">{meta.title}</h1>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#5c7d73]">{meta.subtitle}</p>
        </div>

        {mode === 'forgot' ? (
          <ForgotPasswordPanel
            initialEmail={email}
            onBackToLogin={() => { setErrorMessage(''); setMode('login'); }}
            onCompleted={resetEmail => setEmail(resetEmail)}
          />
        ) : (
          <form
            onSubmit={handleLogin}
            className="space-y-4 rounded-3xl border border-emerald-950/[0.08] bg-white p-6 shadow-[0_18px_40px_-14px_rgba(15,42,42,0.12)]"
          >
            {errorMessage && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="portal-email" className="text-xs font-bold text-[#1d4239]">Work Email Address</Label>
              <div className="relative">
                <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8b82]" />
                <Input
                  id="portal-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={meta.defaultEmail}
                  autoComplete="email"
                  className="h-11 rounded-xl pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="portal-password" className="text-xs font-bold text-[#1d4239]">Password</Label>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-[11px] font-bold text-[#184a3a] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8b82]" />
                <Input
                  id="portal-password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter operator password"
                  autoComplete="current-password"
                  className="h-11 rounded-xl pl-10"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={busy}
              className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-[#195340] to-[#113b2d] text-xs font-extrabold shadow-md shadow-emerald-950/20 hover:brightness-105"
            >
              <span>{busy ? 'Authenticating...' : 'Sign In to Web Portal'}</span>
              <ArrowRight size={15} />
            </Button>

            {allowDemoSwitch && (
              <div className="space-y-2 border-t border-emerald-950/[0.07] pt-3.5">
                <div className="flex items-center justify-between text-[10.5px] font-bold text-[#5d7e74]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles size={11} className="text-emerald-600" />
                    Quick Pilot Demo Unlock
                  </span>
                  <span className="rounded bg-[#eef5f2] px-1.5 py-0.5 text-[9.5px] uppercase">{storageMode}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {meta.demoRoles.map(d => (
                    <button
                      type="button"
                      key={d.role}
                      disabled={busy}
                      onClick={() => handleDemoEnter(d.role)}
                      className="rounded-xl border border-emerald-950/10 bg-[#f6faf8] px-3 py-1.5 text-[11px] font-bold text-[#184a3a] transition hover:border-[#184a3a]/30 hover:bg-[#e8f4ee] cursor-pointer"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 pt-1 text-[10.5px] text-[#5e7e75]">
              <ShieldCheck size={12} className="text-[#184a3a]" />
              <span>Protected with JWT RBAC &amp; Audit Logging</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
