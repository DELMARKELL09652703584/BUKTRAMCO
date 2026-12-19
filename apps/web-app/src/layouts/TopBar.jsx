import React from 'react';
import {
  AlertTriangle, Bell, CheckCircle2, ChevronsUpDown, CloudOff, Info, KeyRound,
  LogOut, PanelLeft, RefreshCw, User, Volume2, VolumeX, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { formatRoleLabel } from '@/app/permissions.js';
import ChangePasswordCard from '@/pages/auth/ChangePasswordCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx';
import { Input, PasswordInput } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { cn } from '@/lib/utils.js';

const WEB_PREVIEW_ROLES = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'cooperative_admin', label: 'Cooperative Admin' },
  { value: 'executive_management', label: 'Executive Board (Read-Only)' },
  { value: 'operations_manager', label: 'Operations Manager' },
  { value: 'finance', label: 'Finance Officer' },
  { value: 'dispatch', label: 'Live Dispatch Console' },
  { value: 'fleet_officer', label: 'Fleet Officer' },
  { value: 'customer_support', label: 'Customer Support' },
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TopBar({ onToggleSidebar, showBrand = false }) {
  const {
    appSurface, workspace, webPortalAuthenticated, adminProfile, setAdminProfile, switchWorkspace,
    soundAlertsEnabled, toggleSoundAlerts, currentUser, wsConnected,
    notifications = [], markAllNotificationsRead,
    isOffline, offlineQueue, syncOfflineQueue, loginWithCredentials, logoutWebPortal, toasts,
  } = useApp();

  const isWebAuthed = Boolean(webPortalAuthenticated);
  const canPreviewRoles = isWebAuthed && ['cooperative_admin', 'super_admin'].includes(currentUser?.role);
  const currentPreviewRole = (appSurface === 'admin' && workspace === 'dispatch')
    ? 'dispatch'
    : (adminProfile || currentUser?.role || 'cooperative_admin');
  const workspaceTitle = workspace === 'dispatch'
    ? 'BUKTRAMCO Dispatch'
    : 'BUKTRAMCO EV Taxi';
  const unreadNotifs = notifications.filter(n => !n.read).length;

  function handlePreviewRoleChange(nextRole) {
    setAdminProfile(nextRole);
    if (nextRole === 'dispatch') {
      switchWorkspace('dispatch');
    } else if (workspace !== 'admin-client') {
      switchWorkspace('admin-client');
    }
  }

  const [authOpen, setAuthOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [authError, setAuthError] = React.useState('');
  const roleMenuRef = React.useRef(null);

  React.useEffect(() => {
    if (!roleMenuOpen) return undefined;
    function onDocClick(e) {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [roleMenuOpen]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      await loginWithCredentials(email, password, true, ['admin-client', 'dispatch']);
      setEmail('');
      setPassword('');
      setAuthOpen(false);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
        {/* Left: Sidebar Toggle + Workspace Switcher Pill (matches Shadcn UI Kit topbar) */}
        <div className="flex min-w-0 items-center gap-2">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
            >
              <PanelLeft size={16} strokeWidth={1.85} />
            </button>
          )}

          {showBrand && (
            <div className="flex items-center gap-2 pr-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-white">
                <Zap size={14} fill="currentColor" />
              </div>
              <span className="text-[14.5px] font-semibold tracking-tight text-zinc-950">BUKTRAMCO</span>
            </div>
          )}

          {isWebAuthed && (
            <div className="relative" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => canPreviewRoles && setRoleMenuOpen(v => !v)}
                className={cn(
                  'inline-flex h-8 items-center gap-2 rounded-lg px-2 text-[13px] font-medium text-zinc-900 transition-colors',
                  canPreviewRoles ? 'cursor-pointer hover:bg-zinc-100' : 'cursor-default',
                )}
              >
                <span
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 rounded-full',
                    workspace === 'dispatch'
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-400'
                      : 'bg-gradient-to-tr from-amber-500 to-orange-400',
                  )}
                />
                <span className="max-w-[170px] truncate">{workspaceTitle}</span>
                {canPreviewRoles && <ChevronsUpDown size={13} className="shrink-0 text-zinc-400" />}
              </button>

              {roleMenuOpen && canPreviewRoles && (
                <div className="absolute left-0 top-full z-50 mt-1.5 w-56 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                  <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-400">
                    Switch Workspace / Role View
                  </div>
                  {WEB_PREVIEW_ROLES.map(opt => {
                    const active = currentPreviewRole === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          handlePreviewRoleChange(opt.value);
                          setRoleMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer',
                          active
                            ? 'bg-zinc-100 font-medium text-zinc-950'
                            : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950',
                        )}
                      >
                        <span className="truncate">{opt.label}</span>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-zinc-950" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {isOffline && (
            <Badge variant="warning" className="gap-1 text-[11px]">
              <CloudOff size={11} /> Offline ({offlineQueue.length})
            </Badge>
          )}

          {offlineQueue.length > 0 && !isOffline && (
            <Button size="sm" variant="outline" onClick={syncOfflineQueue} className="h-7.5 px-2 text-xs">
              <RefreshCw size={12} /> Sync ({offlineQueue.length})
            </Button>
          )}
        </div>

        {/* Right: Minimal Utility Icons + Circular Avatar (matches Shadcn UI Kit topbar) */}
        <div className="flex shrink-0 items-center gap-1.5">
          {isWebAuthed && (
            <>
              <span
                title={wsConnected ? 'Real-time updates connected' : 'Reconnecting WebSocket'}
                className="mr-1 hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600 md:inline-flex"
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'bg-emerald-500' : 'bg-amber-500')} />
                {formatRoleLabel(currentPreviewRole)}
              </span>

              {/* Notifications Bell */}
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
                    aria-label="Notifications"
                    title="Notifications & Alerts"
                    className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
                  >
                    <Bell size={16} strokeWidth={1.85} />
                    {unreadNotifs > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                    )}
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <div className="flex items-start justify-between gap-3 pr-6">
                      <div>
                        <DialogTitle className="flex items-center gap-2 text-zinc-950">
                          <Bell size={16} />
                          Notifications &amp; Alerts
                        </DialogTitle>
                        <DialogDescription className="mt-1">
                          Live updates from fleet, dispatch, and SOS triggers.
                        </DialogDescription>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                        className="h-8 shrink-0 gap-1.5 rounded-lg text-xs"
                      >
                        {soundAlertsEnabled ? <Volume2 size={13} /> : <VolumeX size={13} className="text-zinc-400" />}
                        <span>{soundAlertsEnabled ? 'Sound On' : 'Muted'}</span>
                      </Button>
                    </div>
                  </DialogHeader>
                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {notifications.length ? notifications.slice(0, 15).map(n => (
                      <div
                        key={n.id}
                        className={cn(
                          'flex gap-3 rounded-xl border p-3',
                          n.read ? 'border-zinc-200 bg-zinc-50/70' : 'border-zinc-300 bg-white',
                        )}
                      >
                        <div className="mt-0.5 shrink-0">
                          {n.type === 'alert' && <AlertTriangle size={15} className="text-amber-600" />}
                          {n.type === 'info' && <Info size={15} className="text-zinc-600" />}
                          {n.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium leading-snug text-zinc-950">{n.text}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">{n.time}</p>
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 px-4 py-8 text-center">
                        <Bell size={18} className="mx-auto mb-2 text-zinc-400" />
                        <p className="text-xs font-medium text-zinc-900">No active alerts</p>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>

              {/* Sound Toggle Icon */}
              <button
                type="button"
                onClick={() => toggleSoundAlerts(!soundAlertsEnabled)}
                aria-label={soundAlertsEnabled ? 'Mute sound alerts' : 'Enable sound alerts'}
                title={soundAlertsEnabled ? 'Sound alerts on' : 'Sound alerts muted'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
              >
                {soundAlertsEnabled ? <Volume2 size={16} strokeWidth={1.85} /> : <VolumeX size={16} strokeWidth={1.85} className="text-zinc-400" />}
              </button>

              {/* Circular User Avatar & Account Dialog */}
              <Dialog open={authOpen} onOpenChange={setAuthOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    title={`${currentUser?.fullName || 'Account'} (${formatRoleLabel(currentUser?.role)})`}
                    className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-zinc-950 text-[11px] font-semibold text-white ring-1 ring-zinc-200 transition hover:ring-2 hover:ring-zinc-400"
                  >
                    {getInitials(currentUser?.fullName)}
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-zinc-950">
                      <User size={17} />
                      Operator Account &amp; Security
                    </DialogTitle>
                    <DialogDescription>
                      Manage your signed-in profile, password, role preview, or sign out.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-zinc-950">{currentUser?.fullName}</div>
                        <div className="mt-0.5 text-zinc-500">{currentUser?.email}</div>
                      </div>
                      <Badge variant="secondary" className="font-medium text-zinc-900">
                        {formatRoleLabel(currentUser?.role)}
                      </Badge>
                    </div>
                    <div className="mt-2 border-t border-zinc-200 pt-2 text-[11px] text-zinc-500">
                      Organization ID: <span className="font-medium text-zinc-900">{currentUser?.organizationId}</span>
                    </div>
                  </div>

                  <ChangePasswordCard />

                  <form onSubmit={handleLogin} className="space-y-3 border-t border-zinc-200 pt-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
                      <KeyRound size={13} />
                      Switch Operator Account
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="login-email">Work Email</Label>
                        <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="coopadmin@buktramco.ph" required />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="login-pass">Password</Label>
                        <PasswordInput id="login-pass" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" required />
                      </div>
                    </div>
                    {authError && <p className="text-xs font-medium text-rose-600">{authError}</p>}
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
            </>
          )}
        </div>
      </header>

      {/* Crisp Monochrome Toasts */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-16 z-50 flex w-auto max-w-[360px] flex-col gap-2"
      >
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-xl border px-4 py-3 text-[13px] font-medium text-white shadow-lg',
              t.tone === 'error' ? 'border-rose-700 bg-rose-600' : 'border-zinc-800 bg-zinc-950',
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
