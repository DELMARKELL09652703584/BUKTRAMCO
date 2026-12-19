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
    appSurface, workspace, webPortalAuthenticated,
    soundAlertsEnabled, toggleSoundAlerts, currentUser, wsConnected,
    isOffline, offlineQueue, syncOfflineQueue, loginWithCredentials, logoutWebPortal, toasts,
  } = useApp();

  const isMobileSurface = appSurface === 'mobile';
  const isWebAuthed = !isMobileSurface && webPortalAuthenticated;
  const portalLabel = (appSurface === 'dispatch' || workspace === 'dispatch')
    ? 'Dispatch Console'
    : 'Operations & Admin';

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
      {!isMobileSurface && (
        <header className="sticky top-0 z-40 h-14 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-[1640px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] text-white shadow-xs">
                <Zap size={16} fill="currentColor" />
              </div>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate text-sm font-bold tracking-tight text-[#0b1f3a] sm:text-[15px]">
                  BUKTRAMCO
                </span>
                <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
                <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
                  {portalLabel}
                </span>
              </div>

              {isOffline && (
                <Badge variant="warning" className="gap-1 text-[11px]">
                  <CloudOff size={11} /> <span className="hidden sm:inline">Offline</span> ({offlineQueue.length})
                </Badge>
              )}

              {offlineQueue.length > 0 && !isOffline && (
                <Button size="sm" variant="secondary" onClick={syncOfflineQueue} className="h-8 px-2.5 text-xs font-semibold">
                  <RefreshCw size={12} /> Sync ({offlineQueue.length})
                </Button>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              {isWebAuthed && (
                <>
                  <div
                    title={wsConnected ? 'Real-time updates active' : 'Reconnecting'}
                    className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 md:inline-flex"
                  >
                    <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'bg-emerald-500' : 'bg-amber-500')} />
                    <span>{wsConnected ? 'Live' : 'Syncing'}</span>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                    title={soundAlertsEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
                    className="h-8.5 gap-1.5 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {soundAlertsEnabled ? <Bell size={14} className="text-emerald-600" /> : <BellOff size={14} className="text-slate-400" />}
                    <span className="hidden lg:inline">{soundAlertsEnabled ? 'Alerts' : 'Muted'}</span>
                  </Button>

                  <Dialog open={authOpen} onOpenChange={setAuthOpen}>
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex h-8.5 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 pr-2.5 text-left transition hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0b1f3a] text-[10px] font-bold text-white">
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
                  title="Sign out of Web Portal"
                  className="h-8.5 gap-1.5 rounded-lg border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <LogOut size={13} />
                  <span className="hidden md:inline">Sign Out</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
      )}

      {/* Toasts */}
      <div
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed left-4 right-4 z-50 ml-auto flex w-auto max-w-[360px] flex-col gap-2',
          isMobileSurface ? 'top-4 sm:top-6' : 'top-16',
        )}
      >
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium text-white shadow-lg',
              t.tone === 'error' ? 'border-rose-300 bg-rose-700' : 'border-slate-700 bg-slate-900',
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
