import React from 'react';
import {
  Bell, BellOff, ChevronDown, CloudOff, KeyRound, LogOut, RefreshCw, User, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { formatRoleLabel } from '@/app/permissions.js';
import ChangePasswordCard from '@/components/mobile/ChangePasswordCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx';
import { Input, PasswordInput } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { cn } from '@/lib/utils.js';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TopBar() {
  const {
    appSurface, workspace, passengerAuthenticated, driverAuthenticated, webPortalAuthenticated,
    soundAlertsEnabled, toggleSoundAlerts, currentUser, storageMode, wsConnected,
    isOffline, offlineQueue, syncOfflineQueue, loginWithCredentials, logoutWebPortal, toasts,
  } = useApp();

  const isMobileSurface = appSurface === 'mobile';
  const isMobileAuthed = passengerAuthenticated || driverAuthenticated;
  const isWebAuthed = !isMobileSurface && webPortalAuthenticated;
  const portalLabel = isMobileSurface
    ? (!isMobileAuthed
      ? 'Mobile App'
      : workspace === 'driver'
        ? 'Driver App'
        : 'Passenger App')
    : (appSurface === 'dispatch' || workspace === 'dispatch')
      ? 'Dispatch Operations Portal'
      : 'Admin & Operations Portal';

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
        'sticky top-0 z-40 border-b border-emerald-950/[0.08] bg-white/95 shadow-[0_1px_10px_-3px_rgba(15,42,36,0.06)] backdrop-blur-md',
        isMobileSurface && 'hidden sm:block',
      )}>
        <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#195340] to-[#0f3328] text-white shadow-sm shadow-emerald-950/20 sm:h-10 sm:w-10">
              <Zap size={18} fill="currentColor" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-extrabold tracking-[0.12em] text-[#0f2922] sm:text-[15px]">
                  BUKTRAMCO
                </span>
                <span className="hidden rounded-full border border-[#d6e5df] bg-[#f4f9f6] px-2.5 py-0.5 text-[10.5px] font-bold text-[#2b574b] md:inline-flex items-center gap-1.5">
                  <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'animate-pulse bg-emerald-600' : 'bg-amber-500')} />
                  {storageMode === 'supabase' ? 'Cloud DB' : 'Local DB'} · {wsConnected ? 'Live' : 'Syncing'}
                </span>
              </div>
              <div className="truncate text-[11px] font-semibold text-[#5b7a72]">{portalLabel}</div>
            </div>

            {isOffline && (
              <Badge variant="warning" className="gap-1 text-[10.5px]">
                <CloudOff size={11} /> <span className="hidden sm:inline">Offline</span> ({offlineQueue.length})
              </Badge>
            )}

            {offlineQueue.length > 0 && !isOffline && (
              <Button size="sm" variant="secondary" onClick={syncOfflineQueue} className="h-8 px-2.5 text-[11px] font-bold">
                <RefreshCw size={12} /> Sync ({offlineQueue.length})
              </Button>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            {isWebAuthed && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                  title={soundAlertsEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
                  className="h-9 gap-1.5 rounded-xl border-[#d5e5de] bg-white px-3 text-xs font-bold text-[#184a3a] hover:bg-[#f2f8f5]"
                >
                  {soundAlertsEnabled ? <Bell size={14} className="text-emerald-600" /> : <BellOff size={14} className="text-slate-400" />}
                  <span className="hidden lg:inline">{soundAlertsEnabled ? 'Alerts On' : 'Muted'}</span>
                </Button>

                <Dialog open={authOpen} onOpenChange={setAuthOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#cfe0d9] bg-[#f6faf8] px-2.5 pr-3 text-left transition hover:border-[#184a3a]/35 hover:bg-[#ecf5f1] cursor-pointer"
                    >
                      <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-[#184a3a] text-[10.5px] font-extrabold text-white">
                        {getInitials(currentUser?.fullName)}
                      </span>
                      <span className="hidden min-w-0 sm:block">
                        <span className="block max-w-[130px] truncate text-xs font-bold leading-none text-[#102924]">
                          {currentUser?.fullName || 'Account'}
                        </span>
                        <span className="mt-0.5 block text-[10px] font-semibold leading-none text-[#587970]">
                          {formatRoleLabel(currentUser?.role)}
                        </span>
                      </span>
                      <ChevronDown size={13} className="text-[#5e7f76]" />
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <User size={18} className="text-[#184a3a]" />
                        Operator Account &amp; Security
                      </DialogTitle>
                      <DialogDescription>
                        View your signed-in role, update your password, or switch to another operator account.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-xl border border-[#dce8e2] bg-[#f7fbf9] p-4 text-xs text-[#456a62]">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-[#102924]">{currentUser?.fullName}</div>
                          <div className="mt-0.5 font-medium text-[#5c7d74]">{currentUser?.email}</div>
                        </div>
                        <Badge variant="success" className="font-bold">
                          {formatRoleLabel(currentUser?.role)}
                        </Badge>
                      </div>
                      <div className="mt-2 border-t border-[#e4efea] pt-2 text-[11px] font-semibold text-[#607f76]">
                        Organization ID: <span className="text-[#12332c]">{currentUser?.organizationId}</span>
                      </div>
                    </div>

                    <ChangePasswordCard />

                    <form onSubmit={handleLogin} className="space-y-3 border-t border-border pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#12332c]">
                        <KeyRound size={13} className="text-[#184a3a]" />
                        Switch Operator Account
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor="login-email">Work Email</Label>
                          <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="staff@buktramco.ph" required />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="login-pass">Password</Label>
                          <PasswordInput id="login-pass" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" required />
                        </div>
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
                  title="Sign out of Admin Portal"
                  className="h-9 gap-1.5 rounded-xl border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-50"
                >
                  <LogOut size={13} />
                  <span className="hidden md:inline">Sign Out</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Toasts */}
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
