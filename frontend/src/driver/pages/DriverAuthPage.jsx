import React from 'react';
import { Car, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import InstallAppBanner from '@/components/mobile/InstallAppBanner.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

const DEMO_DRIVER_ACCOUNTS = [
  { label: 'Marco · EV-01', email: 'marco.reyes@buktramco.ph' },
  { label: 'Jessa · EV-02', email: 'jessa.lim@buktramco.ph' },
];

/**
 * Dedicated Driver Sign In page for /driver mobile app.
 * Driver accounts are provisioned strictly by BUKTRAMCO Admin (no public self-registration).
 */
export default function DriverAuthPage({
  email,
  setEmail,
  password,
  setPassword,
  onLogin,
  onDemoLogin,
  submitting,
  errorMessage,
}) {
  const [showPass, setShowPass] = React.useState(false);

  return (
    <div className="space-y-4 py-1">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#195340] via-[#134234] to-[#0c2d23] p-5 text-white shadow-lg shadow-emerald-950/15">
        <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
            <Car size={20} className="text-emerald-200" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/90">
              BUKTRAMCO Driver App
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              Cooperative Driver Sign In
            </h1>
          </div>
        </div>
        <p className="relative mt-2.5 text-[11.5px] leading-relaxed text-emerald-50/85">
          Sign in with the email and password issued by BUKTRAMCO Admin to manage shifts, EV telemetry, trips, and shift remittances.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-[#d6e5df] bg-[#f4f8f6] px-3.5 py-3 text-[11px] text-[#355c51]">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#184a3a]" />
        <span>
          <strong>Admin-Provisioned Only:</strong> Driver accounts are created by Fleet Admin. Need credentials? Contact BUKTRAMCO Operations Admin.
        </span>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          {errorMessage}
        </div>
      )}

      <form onSubmit={onLogin} className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_2px_12px_-4px_rgba(15,42,42,0.06)]">
        <div>
          <Label htmlFor="driver-login-email" className="text-xs font-bold text-[#193b33]">Driver Email</Label>
          <Input
            id="driver-login-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="driver.name@buktramco.ph"
            required
            className="mt-1.5 h-10 bg-[#f8fbfa] text-sm"
          />
        </div>

        <div>
          <Label htmlFor="driver-login-pass" className="text-xs font-bold text-[#193b33]">Password</Label>
          <div className="relative mt-1.5">
            <Input
              id="driver-login-pass"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password set by Admin"
              required
              className="h-10 bg-[#f8fbfa] pr-10 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPass(v => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6d8c83] hover:text-[#184a3a] cursor-pointer"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <Button type="submit" disabled={submitting} className="h-10 w-full gap-1.5 rounded-xl font-bold">
          <Lock size={14} />
          {submitting ? 'Signing in...' : 'Sign In as Driver'}
        </Button>

        <div className="border-t border-emerald-950/[0.08] pt-3 space-y-2">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#6b8b82]">
            Demo Driver Presets (password: buktramco2026)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_DRIVER_ACCOUNTS.map(acct => (
              <button
                key={acct.email}
                type="button"
                onClick={() => { setEmail(acct.email); setPassword('buktramco2026'); }}
                className="rounded-lg border border-[#d6e5df] bg-[#f7fbf9] px-2.5 py-1 text-[11px] font-bold text-[#184a3a] hover:bg-[#e5f3ec] cursor-pointer"
              >
                {acct.label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={onDemoLogin}
            className="h-9.5 w-full rounded-xl border-[#c7dcd3] bg-[#f7fbf9] text-xs font-bold text-[#144736] hover:bg-[#eaf4ef]"
          >
            Continue as Demo Driver (Marco)
          </Button>
        </div>
      </form>

      <InstallAppBanner appLabel="BUKTRAMCO Driver" />
    </div>
  );
}
