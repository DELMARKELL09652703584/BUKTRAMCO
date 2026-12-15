import React from 'react';
import {
  Bell, BellOff, Building2, Car, CloudOff, Database, Lock, LogOut, Radio, RefreshCw, User, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { cn } from '@/lib/utils.js';

const adminTabs = [
  { id: 'admin-client', label: 'Admin Portal', icon: Building2 },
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
    appSurface, workspace, passengerAuthenticated, driverAuthenticated, webPortalAuthenticated,
    soundAlertsEnabled, toggleSoundAlerts, currentUser, storageMode, wsConnected,
    isOffline, offlineQueue, syncOfflineQueue, loginWithCredentials, logoutWebPortal, toasts,
  } = useApp();

  const isMobileSurface = appSurface === 'mobile';
  const isMobileAuthed = passengerAuthenticated || driverAuthenticated;
  const isWebAuthed = !isMobileSurface && webPortalAuthenticated;
  const tabs = isMobileSurface
    ? (!isMobileAuthed ? mobileDefaultTabs : workspace === 'driver' ? driverTabs : passengerTabs)
    : (appSurface === 'dispatch' || workspace === 'dispatch')
      ? dispatchTabs
      : adminTabs;

  const [authOpen, setAuthOpen] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [authError, setAuthError] = React.useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const expected = appSurface === 'dispatch' ? ['dispatch'] : ['admin-client', 'dispatch'];
      await loginWithCredentials(email, password, true, expected);
      setEmail('');
      setPassword('');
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
                  : (appSurface === 'dispatch' || workspace === 'dispatch')
                    ? (import.meta.env.DEV ? 'DISPATCH PORTAL · :5176' : 'DISPATCH PORTAL')
                    : (import.meta.env.DEV ? 'WEB PORTAL · :5173' : 'WEB PORTAL')}
              </div>
            </div>

            <Badge variant="outline" className="ml-2 hidden gap-1.5 border-[#d6e5df] bg-[#f7faf9] px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-[#456a60] md:inline-flex">
              <Database size={11} />
              {storageMode === 'supabase' ? 'SUPABASE LIVE' : 'LIVE DATABASE'}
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

            {offlineQueue.length > 0 && !isOffline && (
              <Button size="sm" variant="secondary" onClick={syncOfflineQueue} className="h-7 px-2.5 text-[10px] font-bold">
                <RefreshCw size={11} /> Sync ({offlineQueue.length})
              </Button>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:flex-wrap sm:gap-2">
            {isWebAuthed && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                title={soundAlertsEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
                className="h-8 gap-1.5 rounded-xl border-emerald-950/15 px-2.5 text-[11px] font-bold text-[#184a3a] sm:h-9"
              >
                {soundAlertsEnabled ? <Bell size={13} className="text-emerald-600" /> : <BellOff size={13} className="text-slate-400" />}
                <span className="hidden md:inline">{soundAlertsEnabled ? 'Alerts On' : 'Muted'}</span>
              </Button>
            )}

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

            {isWebAuthed && (
              <>
                <Dialog open={authOpen} onOpenChange={setAuthOpen}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 rounded-xl border-[#184a3a] bg-[#184a3a] px-2.5 text-[11px] font-bold text-white hover:bg-[#12382c] hover:text-white sm:h-9 sm:gap-2 sm:px-3 sm:text-xs"
                    >
                      <Lock size={12} className="sm:h-[13px] sm:w-[13px]" />
                      <span className="max-w-[84px] truncate sm:max-w-[110px]">{currentUser?.fullName?.split(' ')[0] || 'Account'}</span>
                      <span className="hidden rounded-md bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white sm:inline">
                        {currentUser?.role?.replace('_', ' ') || 'staff'}
                      </span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Operator Account &amp; Security</DialogTitle>
                      <DialogDescription>
                        Update your current password or sign in as another authorized operator.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-xl border border-border bg-[#f7fbf9] p-3.5 text-xs text-[#456a62]">
                      <div><span className="font-bold text-[#12332c]">Signed in:</span> {currentUser?.fullName} ({currentUser?.role?.replace('_', ' ')})</div>
                      <div className="mt-1"><span className="font-bold text-[#12332c]">Email:</span> {currentUser?.email}</div>
                      <div className="mt-1"><span className="font-bold text-[#12332c]">Organization:</span> {currentUser?.organizationId}</div>
                    </div>

                    <ChangePasswordCard />

                    <form onSubmit={handleLogin} className="space-y-3 border-t border-border pt-3">
                      <div className="text-xs font-extrabold text-[#12332c]">Switch Operator Account</div>
                      <div className="space-y-1.5">
                        <Label htmlFor="login-email">Work Email</Label>
                        <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="operator@buktramco.ph" required />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="login-pass">Password</Label>
                        <Input id="login-pass" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" required />
                      </div>
                      {authError && <p className="text-xs font-semibold text-rose-600">{authError}</p>}
                      <div className="flex justify-between gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          className="border-rose-200 text-rose-700 hover:bg-rose-50"
                          onClick={() => { setAuthOpen(false); logoutWebPortal(); }}
                        >
                          <LogOut size={13} className="mr-1.5" />
                          Sign Out
                        </Button>
                        <div className="flex gap-2">
                          <Button type="button" variant="outline" onClick={() => setAuthOpen(false)}>Close</Button>
                          <Button type="submit">Switch Account</Button>
                        </div>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={logoutWebPortal}
                  title="Sign out and lock portal"
                  className="h-8 gap-1 rounded-xl border-rose-200/80 px-2.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 sm:h-9"
                >
                  <LogOut size={13} />
                  <span className="hidden xl:inline">Sign Out</span>
                </Button>
              </>
            )}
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
