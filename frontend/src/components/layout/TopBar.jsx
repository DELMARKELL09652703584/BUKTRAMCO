import React from 'react';
import {
  AlertTriangle, Bell, CheckCircle2, ChevronDown, CloudOff, Info, KeyRound, LogOut, RefreshCw, User, Volume2, VolumeX, Zap,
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

const WEB_PREVIEW_ROLES = [
  { value: 'super_admin', label: '01 · Super Admin' },
  { value: 'cooperative_admin', label: '02 · Cooperative Admin' },
  { value: 'executive_management', label: '03 · Executive Management / Board' },
  { value: 'operations_manager', label: '04 · Operations Manager' },
  { value: 'finance', label: '05 · Finance Officer / Cashier' },
  { value: 'dispatch', label: '06 · Dispatcher' },
  { value: 'fleet_officer', label: '07 · Fleet Management Officer' },
  { value: 'customer_support', label: '08 · Customer Support Officer' },
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TopBar() {
  const {
    appSurface, workspace, webPortalAuthenticated, adminProfile, setAdminProfile, switchWorkspace,
    soundAlertsEnabled, toggleSoundAlerts, currentUser, wsConnected,
    notifications = [], markAllNotificationsRead,
    isOffline, offlineQueue, syncOfflineQueue, loginWithCredentials, logoutWebPortal, toasts,
  } = useApp();

  const isMobileSurface = appSurface === 'mobile';
  const isWebAuthed = !isMobileSurface && webPortalAuthenticated;
  const canPreviewRoles = isWebAuthed && ['cooperative_admin', 'super_admin'].includes(currentUser?.role);
  const currentPreviewRole = (appSurface === 'admin' && workspace === 'dispatch')
    ? 'dispatch'
    : (adminProfile || currentUser?.role || 'cooperative_admin');
  const portalLabel = (appSurface === 'dispatch' || workspace === 'dispatch')
    ? 'Dispatch Console'
    : isWebAuthed
      ? formatRoleLabel(currentPreviewRole)
      : 'Admin Portal';
  const unreadNotifs = notifications.filter(n => !n.read).length;

  function handlePreviewRoleChange(nextRole) {
    setAdminProfile(nextRole);
    if (appSurface === 'admin') {
      if (nextRole === 'dispatch') {
        switchWorkspace('dispatch');
      } else if (workspace !== 'admin-client') {
        switchWorkspace('admin-client');
      }
    }
  }

  const [authOpen, setAuthOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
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

                  {canPreviewRoles && appSurface !== 'dispatch' && (
                    <select
                      aria-label="Switch demo role view"
                      value={currentPreviewRole}
                      onChange={e => handlePreviewRoleChange(e.target.value)}
                      className="hidden h-9 max-w-[215px] cursor-pointer truncate rounded-xl border border-blue-200/80 bg-[#eff6ff] px-2.5 text-xs font-semibold text-[#1d4ed8] transition hover:border-[#2563eb] focus:outline-none md:block"
                    >
                      {WEB_PREVIEW_ROLES.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  )}

                  <Dialog
                    open={notifOpen}
                    onOpenChange={open => {
                      setNotifOpen(open);
                      if (open && unreadNotifs > 0) markAllNotificationsRead();
                    }}
                  >
                    <DialogTrigger asChild>
                      <button
                        type="button"
                        aria-label="Notifications and alerts"
                        title="Notifications & Alerts"
                        className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#0b1f3a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                      >
                        <Bell size={16} />
                        {unreadNotifs > 0 && (
                          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white tabular-nums">
                            {unreadNotifs > 9 ? '9+' : unreadNotifs}
                          </span>
                        )}
                      </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <div className="flex items-start justify-between gap-3 pr-6">
                          <div>
                            <DialogTitle className="flex items-center gap-2 text-[#0b1f3a]">
                              <Bell size={16} className="text-[#2563eb]" />
                              Notifications &amp; Alerts
                            </DialogTitle>
                            <DialogDescription className="mt-1">
                              Live operational updates from fleet, dispatch, and SOS triggers.
                            </DialogDescription>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                            title={soundAlertsEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
                            className="h-8 shrink-0 gap-1.5 rounded-lg border-slate-200 text-xs font-medium text-slate-700"
                          >
                            {soundAlertsEnabled
                              ? <Volume2 size={13} className="text-[#2563eb]" />
                              : <VolumeX size={13} className="text-slate-400" />}
                            <span>{soundAlertsEnabled ? 'Sound On' : 'Muted'}</span>
                          </Button>
                        </div>
                      </DialogHeader>
                      <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                        {notifications.length ? notifications.slice(0, 15).map(n => (
                          <div
                            key={n.id}
                            className={cn(
                              'flex gap-3 rounded-xl border p-3',
                              n.read ? 'border-slate-200 bg-slate-50/70' : 'border-blue-200 bg-[#eff6ff]/70',
                            )}
                          >
                            <div className="mt-0.5 shrink-0">
                              {n.type === 'alert' && <AlertTriangle size={15} className="text-amber-600" />}
                              {n.type === 'info' && <Info size={15} className="text-[#2563eb]" />}
                              {n.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600" />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-semibold leading-snug text-[#0b1f3a]">{n.text}</p>
                              <p className="mt-0.5 text-[11px] font-medium text-slate-500">{n.time}</p>
                            </div>
                          </div>
                        )) : (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                            <Bell size={18} className="mx-auto mb-2 text-slate-400" />
                            <p className="text-xs font-semibold text-[#0b1f3a]">No active alerts</p>
                            <p className="mt-1 text-[11px] text-slate-500">System and dispatch notifications will appear here.</p>
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>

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
                        <span className="block max-w-[130px] truncate text-xs font-bold leading-none text-[#0b1f3a]">
                          {currentUser?.fullName || 'Account'}
                        </span>
                        <span className="mt-0.5 block max-w-[130px] truncate text-[10px] font-semibold leading-none text-slate-500">
                          {formatRoleLabel(currentPreviewRole)}
                        </span>
                      </span>
                      <ChevronDown size={13} className="text-slate-400" />
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-[#0b1f3a]">
                        <User size={18} className="text-[#2563eb]" />
                        Operator Account &amp; Security
                      </DialogTitle>
                      <DialogDescription>
                        View your signed-in role, preview all 8 web roles, update your password, or switch operator accounts.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-[#0b1f3a]">{currentUser?.fullName}</div>
                          <div className="mt-0.5 font-medium text-slate-500">{currentUser?.email}</div>
                        </div>
                        <Badge variant="secondary" className="font-bold text-[#2563eb]">
                          {formatRoleLabel(currentUser?.role)}
                        </Badge>
                      </div>
                      <div className="mt-2 border-t border-slate-200/80 pt-2 text-[11px] font-semibold text-slate-500">
                        Organization ID: <span className="text-[#0b1f3a]">{currentUser?.organizationId}</span>
                      </div>
                    </div>

                    {canPreviewRoles && appSurface !== 'dispatch' && (
                      <div className="space-y-1.5 rounded-xl border border-blue-200/80 bg-[#eff6ff]/60 p-3">
                        <Label htmlFor="modal-role-preview" className="text-xs font-bold text-[#0b1f3a]">
                          Preview Role View (All 8 Web Roles)
                        </Label>
                        <select
                          id="modal-role-preview"
                          value={currentPreviewRole}
                          onChange={e => { handlePreviewRoleChange(e.target.value); setAuthOpen(false); }}
                          className="h-9.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0b1f3a] focus:outline-none"
                        >
                          {WEB_PREVIEW_ROLES.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <ChangePasswordCard />

                    <form onSubmit={handleLogin} className="space-y-3 border-t border-border pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0b1f3a]">
                        <KeyRound size={13} className="text-[#2563eb]" />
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
          'pointer-events-none fixed left-4 right-4 z-[1200] ml-auto flex w-auto max-w-[360px] flex-col gap-2',
          isMobileSurface ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6' : 'top-16',
        )}
      >
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-none rounded-xl border px-4 py-3 text-sm font-medium text-white shadow-lg',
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
