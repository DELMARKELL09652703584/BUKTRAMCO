import React from 'react';
import {
  Building2, Car, CloudOff, Database, Lock, Radio, RefreshCw, ShieldCheck, User, Wifi, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { cn } from '@/lib/utils.js';

const superAdminTabs = [
  { id: 'super-admin', label: 'Super Admin', icon: ShieldCheck },
];

const adminTabs = [
  { id: 'admin-client', label: 'Admin', icon: Building2 },
];

const dispatchTabs = [
  { id: 'dispatch', label: 'Dispatch', icon: Radio },
];

const mobileDefaultTabs = [
  { id: 'mobile', label: 'Mobile App', icon: User },
];

const passengerTabs = [
  { id: 'user', label: 'Passenger App', icon: User },
];

const driverTabs = [
  { id: 'driver', label: 'Driver App', icon: Car },
];

export default function TopBar() {
  const {
    appSurface, workspace, passengerAuthenticated, driverAuthenticated, currentUser, storageMode, wsConnected, strictAuthMode, setStrictAuthMode,
    isOffline, simulatedOffline, setSimulatedOffline, offlineQueue, syncOfflineQueue,
    loginWithCredentials, toasts,
  } = useApp();

  const isMobileSurface = appSurface === 'mobile';
  const isMobileAuthed = passengerAuthenticated || driverAuthenticated;
  const tabs = isMobileSurface
    ? (!isMobileAuthed ? mobileDefaultTabs : workspace === 'driver' ? driverTabs : passengerTabs)
    : appSurface === 'super-admin'
      ? superAdminTabs
      : appSurface === 'dispatch'
        ? dispatchTabs
        : adminTabs;
  const presetAccounts = isMobileSurface
    ? (workspace === 'driver'
      ? [
        ['Driver (Marco · EV-01)', 'marco.reyes@buktramco.ph'],
        ['Driver (Jessa · EV-02)', 'jessa.lim@buktramco.ph'],
      ]
      : [
        ['Passenger (Alex)', 'alex.santos@passenger.ph'],
        ['Driver (Marco · EV-01)', 'marco.reyes@buktramco.ph'],
      ])
    : appSurface === 'super-admin'
      ? [
        ['Tech Admin', 'techadmin@buktramco.ph'],
      ]
      : appSurface === 'dispatch'
        ? [
          ['Dispatch', 'dispatch@buktramco.ph'],
        ]
        : [
          ['Management', 'management@buktramco.ph'],
          ['Finance', 'finance@buktramco.ph'],
        ];

  const [authOpen, setAuthOpen] = React.useState(false);
  const [email, setEmail] = React.useState(
    isMobileSurface
      ? (workspace === 'driver' ? 'marco.reyes@buktramco.ph' : 'alex.santos@passenger.ph')
      : appSurface === 'super-admin'
        ? 'techadmin@buktramco.ph'
        : appSurface === 'dispatch'
          ? 'dispatch@buktramco.ph'
          : 'management@buktramco.ph',
  );
  const [password, setPassword] = React.useState('buktramco2026');
  const [authError, setAuthError] = React.useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      await loginWithCredentials(email, password, true);
      setAuthOpen(false);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  return (
    <>
      <header className={cn(
        'sticky top-0 z-40 border-b border-emerald-950/[0.08] bg-white/95 shadow-[0_1px_8px_-2px_rgba(15,42,42,0.06)] backdrop-blur-md',
        isMobileSurface && 'hidden sm:block',
      )}>
      <div className="mx-auto flex max-w-[1640px] flex-nowrap items-center justify-between gap-2 px-3 py-2 sm:flex-wrap sm:gap-3 sm:px-6 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#195340] to-[#0f3328] text-white shadow-sm shadow-emerald-950/20 sm:h-10 sm:w-10 sm:rounded-xl">
            <Zap size={16} fill="currentColor" className="sm:h-[19px] sm:w-[19px]" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-extrabold tracking-[0.14em] text-[#102924] sm:text-[15px]">BUKTRAMCO</div>
            <div className="truncate text-[9px] font-bold tracking-[0.16em] text-[#5c7c73] sm:text-[10px] sm:tracking-[0.18em]">
              {isMobileSurface
                ? (!isMobileAuthed
                  ? (import.meta.env.DEV ? 'MOBILE APP · :5174' : 'MOBILE APP')
                  : workspace === 'driver'
                    ? (import.meta.env.DEV ? 'DRIVER APP · :5174' : 'DRIVER APP')
                    : (import.meta.env.DEV ? 'PASSENGER APP · :5174' : 'PASSENGER APP'))
                : appSurface === 'super-admin'
                  ? (import.meta.env.DEV ? 'SUPER ADMIN · :5175' : 'SUPER ADMIN PORTAL')
                  : appSurface === 'dispatch'
                    ? (import.meta.env.DEV ? 'DISPATCH PORTAL · :5176' : 'DISPATCH PORTAL')
                    : (import.meta.env.DEV ? 'ADMIN PORTAL · :5173' : 'ADMIN PORTAL')}
            </div>
          </div>

          <Badge variant="outline" className="ml-2 hidden gap-1.5 border-[#d6e5df] bg-[#f7faf9] px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-[#456a60] md:inline-flex">
            <Database size={11} />
            {storageMode === 'supabase' ? 'SUPABASE LIVE' : 'REST API · LOCAL STORE'}
          </Badge>

          <Badge variant={wsConnected ? 'success' : 'outline'} className="hidden gap-1.5 text-[10px] font-bold lg:inline-flex">
            <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'animate-pulse bg-emerald-600' : 'bg-slate-400')} />
            {wsConnected ? 'WS LIVE' : 'WS SYNC'}
          </Badge>

          {isOffline && (
            <Badge variant="warning" className="gap-1 text-[10px]">
              <CloudOff size={11} /> <span className="hidden sm:inline">Offline</span> ({offlineQueue.length})
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:flex-wrap sm:gap-2">
          {/* Connectivity resilience simulator & sync */}
          <div className="hidden items-center gap-2 rounded-xl border border-emerald-950/[0.08] bg-[#f7faf9] px-3 py-1.5 text-[11px] font-bold text-[#4e6e65] lg:flex">
            <Wifi size={13} className={isOffline ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Offline sim</span>
            <Switch checked={simulatedOffline} onCheckedChange={setSimulatedOffline} aria-label="Simulate offline buffering mode" />
            {offlineQueue.length > 0 && !isOffline && (
              <Button size="sm" variant="secondary" onClick={syncOfflineQueue} className="h-6 px-2 text-[10px]">
                <RefreshCw size={11} /> Sync ({offlineQueue.length})
              </Button>
            )}
          </div>

          {/* Isolated Portal Indicator */}
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <div
                key={t.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#184a3a] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs sm:px-3 sm:py-2 sm:text-xs"
              >
                <Icon size={13} className="sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
              </div>
            );
          })}

          {/* Real RBAC Sign-In Modal */}
          <Dialog open={authOpen} onOpenChange={setAuthOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className={cn(
                  'h-8 gap-1.5 rounded-xl px-2.5 text-[11px] font-bold sm:h-9 sm:gap-2 sm:px-3 sm:text-xs',
                  strictAuthMode
                    ? 'border-[#184a3a] bg-[#184a3a] text-white hover:bg-[#12382c] hover:text-white'
                    : 'border-emerald-950/15 bg-white text-[#102924] hover:bg-[#f4f8f6]',
                )}
              >
                <Lock size={12} className="sm:h-[13px] sm:w-[13px]" />
                <span className="max-w-[84px] truncate sm:max-w-[110px]">{currentUser?.fullName?.split(' ')[0] || 'Account'}</span>
                <span className={cn(
                  'hidden rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase sm:inline',
                  strictAuthMode ? 'bg-white/20 text-white' : 'bg-[#e8f2ee] text-[#184a3a]',
                )}>
                  {currentUser?.role?.replace('_', ' ') || 'guest'}
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Account & RBAC Session</DialogTitle>
                <DialogDescription>
                  Sign in with a verified JWT account for strict role isolation, or keep demo switching active.
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-xl border border-border bg-[#f7fbf9] p-3.5 text-xs text-[#456a62]">
                <div><span className="font-bold text-[#12332c]">Signed in:</span> {currentUser?.fullName} ({currentUser?.role})</div>
                <div className="mt-1"><span className="font-bold text-[#12332c]">Organization:</span> {currentUser?.organizationId}</div>
                <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                  <span className="font-medium">Strict RBAC Portal Lock</span>
                  <Switch checked={strictAuthMode} onCheckedChange={setStrictAuthMode} />
                </div>
              </div>
              <form onSubmit={handleLogin} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-pass">Password (demo: buktramco2026)</Label>
                  <Input id="login-pass" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
                {authError && <p className="text-xs font-semibold text-rose-600">{authError}</p>}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {presetAccounts.map(([label, addr]) => (
                    <button
                      type="button"
                      key={addr}
                      onClick={() => { setEmail(addr); setPassword('buktramco2026'); }}
                      className="rounded-lg border border-border bg-[#f7fbf9] px-2.5 py-1 text-[10.5px] font-bold text-[#184a3a] hover:bg-secondary cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setAuthOpen(false)}>Close</Button>
                  <Button type="submit">Sign in</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      </header>

      {/* Toasts (kept outside header so alerts still display on phones when mobile TopBar is hidden) */}
      <div
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed left-4 right-4 z-50 ml-auto flex w-auto max-w-[360px] flex-col gap-2',
          isMobileSurface ? 'top-16 sm:top-20' : 'top-20',
        )}
      >
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium text-white shadow-lg',
              t.tone === 'error' ? 'border-rose-300 bg-rose-700' : 'border-[#cfe3da] bg-[#163a3a]',
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
