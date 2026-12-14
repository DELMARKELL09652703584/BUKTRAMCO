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

const adminTabs = [
  { id: 'super-admin', label: 'Super Admin', icon: ShieldCheck },
  { id: 'admin-client', label: 'Admin', icon: Building2 },
  { id: 'dispatch', label: 'Dispatch', icon: Radio },
];

const mobileTabs = [
  { id: 'user', label: 'Passenger App', icon: User },
  { id: 'driver', label: 'Driver App', icon: Car },
];

export default function TopBar() {
  const {
    appSurface, workspace, setWorkspace, currentUser, storageMode, wsConnected, strictAuthMode, setStrictAuthMode,
    isOffline, simulatedOffline, setSimulatedOffline, offlineQueue, syncOfflineQueue,
    loginWithCredentials, toasts,
  } = useApp();

  const tabs = appSurface === 'mobile' ? mobileTabs : adminTabs;
  const presetAccounts = appSurface === 'mobile'
    ? [
      ['Passenger (Alex)', 'alex.santos@passenger.ph'],
      ['Driver (Marco · EV-01)', 'marco.reyes@buktramco.ph'],
      ['Driver (Jessa · EV-02)', 'jessa.lim@buktramco.ph'],
    ]
    : [
      ['Tech Admin', 'techadmin@buktramco.ph'],
      ['Management', 'management@buktramco.ph'],
      ['Dispatch', 'dispatch@buktramco.ph'],
      ['Finance', 'finance@buktramco.ph'],
    ];

  const [authOpen, setAuthOpen] = React.useState(false);
  const [email, setEmail] = React.useState(appSurface === 'mobile' ? 'alex.santos@passenger.ph' : 'management@buktramco.ph');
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
    <header className="sticky top-0 z-40 border-b border-[#d3e6df] bg-[#f7fbf9]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#184a3a] text-white shadow-sm">
            <Zap size={20} fill="currentColor" />
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-extrabold tracking-[0.14em] text-[#163a3a]">BUKTRAMCO</div>
            <div className="text-[10px] font-semibold tracking-[0.22em] text-[#5f7f76]">
              {appSurface === 'mobile' ? 'MOBILE APPS · :5174' : 'ADMIN PORTAL · :5173'}
            </div>
          </div>

          <Badge variant="outline" className="ml-2 hidden gap-1.5 border-[#cfe3da] bg-white px-2.5 py-1 text-[10px] tracking-[0.12em] text-[#4e7a6c] md:inline-flex">
            <Database size={11} />
            {storageMode === 'supabase' ? 'SUPABASE LIVE' : 'REST API · LOCAL STORE'}
          </Badge>

          <Badge variant={wsConnected ? 'success' : 'outline'} className="hidden gap-1 text-[10px] lg:inline-flex">
            <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400')} />
            {wsConnected ? 'WS LIVE' : 'WS SYNC'}
          </Badge>

          {isOffline && (
            <Badge variant="warning" className="gap-1">
              <CloudOff size={11} /> Offline ({offlineQueue.length} buffered)
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Slide 10 Connectivity resilience simulator & sync */}
          <div className="hidden items-center gap-2 rounded-xl border border-[#d3e6df] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#55756c] lg:flex">
            <Wifi size={13} className={isOffline ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Offline sim</span>
            <Switch checked={simulatedOffline} onCheckedChange={setSimulatedOffline} aria-label="Simulate offline buffering mode" />
            {offlineQueue.length > 0 && !isOffline && (
              <Button size="sm" variant="secondary" onClick={syncOfflineQueue} className="h-6 px-2 text-[10px]">
                <RefreshCw size={11} /> Sync ({offlineQueue.length})
              </Button>
            )}
          </div>

          {/* Portal switcher matching Slide 3 & Slide 5 */}
          <div className="flex rounded-xl border border-[#d3e6df] bg-white p-1 shadow-xs">
            {tabs.map(t => {
              const Icon = t.icon;
              const active = workspace === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setWorkspace(t.id)}
                  aria-label={t.label}
                  aria-pressed={active}
                  title={t.label}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    active ? 'bg-[#184a3a] text-white shadow-sm' : 'text-[#55756c] hover:bg-[#f0f7f4]',
                  )}
                >
                  <Icon size={15} />
                  <span className="hidden xl:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Real RBAC Sign-In Modal */}
          <Dialog open={authOpen} onOpenChange={setAuthOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant={strictAuthMode ? 'default' : 'outline'} className="h-9 gap-1.5 text-xs">
                <Lock size={13} />
                <span className="max-w-[110px] truncate">{currentUser?.fullName?.split(' ')[0] || 'Account'}</span>
                <span className="hidden rounded bg-black/10 px-1.5 py-0.5 text-[9px] uppercase sm:inline">
                  {currentUser?.role?.replace('_', ' ') || 'guest'}
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Account & RBAC Session</DialogTitle>
                <DialogDescription>
                  Sign in with a real JWT account to test Slide 10 role isolation, or keep Demo Switch unlocked for the 15-minute Board walkthrough.
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-xl border border-border bg-[#f7fbf9] p-3 text-xs text-[#456a62]">
                <div><span className="font-bold">Signed in:</span> {currentUser?.fullName} ({currentUser?.role})</div>
                <div className="mt-1"><span className="font-bold">Organization:</span> {currentUser?.organizationId}</div>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                  <span>Strict RBAC Portal Lock (blocks switching without login)</span>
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
                      className="rounded-lg border border-border bg-[#f7fbf9] px-2 py-1 text-[10px] font-semibold text-[#315d47] hover:bg-secondary cursor-pointer"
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

      {/* Toasts */}
      <div aria-live="polite" className="pointer-events-none fixed left-4 right-4 top-20 z-50 ml-auto flex w-auto max-w-[360px] flex-col gap-2">
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-xl border px-4 py-3 text-sm text-white shadow-lg',
              t.tone === 'error' ? 'border-rose-300 bg-rose-700' : 'border-[#cfe3da] bg-[#163a3a]',
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </header>
  );
}
