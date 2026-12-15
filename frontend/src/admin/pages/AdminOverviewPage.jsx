import React from 'react';
import {
  AlertTriangle, ArrowRight, CalendarClock, CarFront, CheckCircle2,
  LifeBuoy, MapPinned, Megaphone, Receipt, ShieldCheck, UserPlus, Wallet,
} from 'lucide-react';
import AlertsAndLedgerCard from '@/admin/components/AlertsAndLedgerCard.jsx';
import BookingActivityCard from '@/admin/components/BookingActivityCard.jsx';
import PilotScorecardCard from '@/admin/components/PilotScorecardCard.jsx';
import RecentBookingsCard from '@/admin/components/RecentBookingsCard.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Operations Overview page presenting clickable KPIs, role-filtered
 * quick actions, attention checklist, live fleet map, 7-day volume chart,
 * recent bookings, payment alerts, and SLA targets.
 */
export default function AdminOverviewPage({
  role,
  stats,
  pilotMetrics,
  activity,
  fleet,
  chargingStations,
  bookings,
  notifications,
  ledger,
  pendingLedgerCount = 0,
  pendingRemittancesCount = 0,
  openSupportCount = 0,
  canViewPayments,
  canReconcilePayments,
  onNavigate,
  onReconcile,
}) {
  const pendingCount = pendingLedgerCount + pendingRemittancesCount;

  const candidateActions = [
    { id: 'drivers', label: 'Add Driver & Login', desc: 'Issue Driver App credentials', icon: UserPlus, perm: 'drivers.manage.own' },
    { id: 'vehicles', label: 'Manage EV Fleet', desc: 'Plates, permits & assignments', icon: CarFront, perm: 'fleet.read.own' },
    { id: 'map', label: 'Live Fleet Map', desc: 'Track EV units & charging hubs', icon: MapPinned, perm: 'fleet.read.own' },
    ...(canViewPayments ? [{
      id: 'payments',
      label: 'Verify Payments',
      desc: pendingCount > 0 ? `${pendingCount} awaiting check` : 'All settlements clear',
      icon: Receipt,
      badge: pendingCount,
      perm: 'payments.read.own',
    }] : []),
    { id: 'governance', label: 'Send Announcement', desc: 'Broadcast to drivers & riders', icon: Megaphone, perm: 'governance.manage.own' },
    { id: 'users', label: 'Staff & Accounts', desc: 'Manage personnel logins', icon: ShieldCheck, perm: 'platform.users.manage' },
  ];

  const quickActions = candidateActions.filter(a => hasPermission(role, a.perm)).slice(0, 5);

  const reviewItems = [
    hasPermission(role, 'bookings.read.own') && stats.activeBookings > 0
      ? { id: 'bookings', label: `${stats.activeBookings} active booking${stats.activeBookings > 1 ? 's' : ''}` }
      : null,
    canViewPayments && pendingRemittancesCount > 0
      ? { id: 'remittance', label: `${pendingRemittancesCount} pending remittance${pendingRemittancesCount > 1 ? 's' : ''}` }
      : null,
    hasPermission(role, 'support.read.own') && openSupportCount > 0
      ? { id: 'support', label: `${openSupportCount} open support ticket${openSupportCount > 1 ? 's' : ''}` }
      : null,
    hasPermission(role, 'ev.read.own') && stats.needsAttention > 0
      ? { id: 'charging', label: `${stats.needsAttention} EV needing charge/service` }
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      {/* First-Time Friendly Daily Summary & Actionable Queues Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6e7df] bg-gradient-to-r from-[#f2faf6] via-white to-[#f7fbf9] px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e3f4ec] text-[#184a3a]">
            {reviewItems.length > 0 ? <AlertTriangle size={17} className="text-amber-600" /> : <CheckCircle2 size={17} className="text-emerald-600" />}
          </div>
          <div>
            <div className="text-[13px] font-bold text-[#102924]">
              {reviewItems.length > 0 ? 'Items needing your attention today' : 'All queues clear — operations running smoothly'}
            </div>
            <div className="text-xs text-[#597970]">
              {reviewItems.length > 0
                ? 'Click any item on the right to jump directly to the queue.'
                : 'No pending remittances, urgent alerts, or stalled bookings at the moment.'}
            </div>
          </div>
        </div>
        {reviewItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {reviewItems.map(item => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onNavigate(item.id)}
                className="h-8 gap-1.5 rounded-xl border-[#cde0d8] bg-white px-3 text-xs font-bold text-[#184a3a] hover:bg-[#e9f5ef]"
              >
                <span>{item.label}</span>
                <ArrowRight size={12} />
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Clickable Top KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {hasPermission(role, 'fleet.read.own') ? (
          <PortalStatCard
            icon={CarFront}
            label="Active EV Fleet"
            value={`${stats.activeFleet} / ${stats.totalFleet}`}
            note={`${stats.available} ready for dispatch`}
            tone="emerald"
            onClick={() => onNavigate('vehicles')}
            actionLabel="Manage"
          />
        ) : (
          <PortalStatCard
            icon={CarFront}
            label="Active EV Fleet"
            value={`${stats.activeFleet} / ${stats.totalFleet}`}
            note={`${stats.available} ready in service corridor`}
            tone="emerald"
          />
        )}

        {hasPermission(role, 'bookings.read.own') ? (
          <PortalStatCard
            icon={CalendarClock}
            label="Active Bookings"
            value={String(stats.activeBookings)}
            note={`${stats.completedCount} completed trips`}
            tone="sky"
            onClick={() => onNavigate('bookings')}
            actionLabel="Monitor"
          />
        ) : (
          <PortalStatCard
            icon={CalendarClock}
            label="Completed Trips"
            value={String(stats.completedCount)}
            note="Platform trip summary"
            tone="sky"
          />
        )}

        {canViewPayments ? (
          <PortalStatCard
            icon={Wallet}
            label="Recorded Fares"
            value={peso(stats.recordedFares)}
            note="Completed trip ledger"
            tone="emerald"
            onClick={() => onNavigate('payments')}
            actionLabel="Ledger"
          />
        ) : (
          <PortalStatCard
            icon={ShieldCheck}
            label="User Accounts"
            value="RBAC Active"
            note="10-role cooperative security"
            tone="emerald"
            onClick={() => onNavigate('users')}
            actionLabel="Accounts"
          />
        )}

        {hasPermission(role, 'support.read.own') ? (
          <PortalStatCard
            icon={LifeBuoy}
            label="Open Support Tickets"
            value={String(openSupportCount)}
            note={stats.needsAttention > 0 ? `${stats.needsAttention} fleet unit alert(s)` : 'Support queue status'}
            tone={openSupportCount > 0 ? 'amber' : 'emerald'}
            onClick={() => onNavigate('support')}
            actionLabel="Resolve"
          />
        ) : (
          <PortalStatCard
            icon={AlertTriangle}
            label="Needs Attention"
            value={String(stats.needsAttention)}
            note="Low charge / charging / hold"
            tone="amber"
            onClick={hasPermission(role, 'ev.read.own') ? () => onNavigate('charging') : undefined}
            actionLabel={hasPermission(role, 'ev.read.own') ? 'Inspect' : undefined}
          />
        )}
      </div>

      {/* Quick Actions Strip */}
      {quickActions.length > 0 && (
        <div className="rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_1px_2px_rgba(15,42,36,0.04),0_8px_22px_-12px_rgba(15,42,36,0.08)] sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#53736a]">
              Quick Shortcuts
            </span>
            <span className="text-xs font-medium text-[#6f8e85]">
              Most frequent tasks for your role
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(195px,1fr))]">
            {quickActions.map(action => {
              const Icon = action.icon;
              return (
                <button
                  type="button"
                  key={action.id}
                  onClick={() => onNavigate(action.id)}
                  className="group flex items-center gap-3 rounded-xl border border-[#dfe9e4] bg-[#f8fbfa] px-3.5 py-3 text-left transition hover:border-[#184a3a]/35 hover:bg-[#edf6f1] cursor-pointer"
                >
                  <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-white text-[#184a3a] shadow-xs ring-1 ring-emerald-950/5 transition group-hover:bg-[#184a3a] group-hover:text-white">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold text-[#102924]">{action.label}</span>
                      {action.badge > 0 && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                          {action.badge}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[11px] font-medium text-[#5e7e75]">{action.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Charts & Map Split */}
      <div className="grid gap-5 xl:grid-cols-2">
        <BookingActivityCard activity={activity} />
        {hasPermission(role, 'fleet.read.own') ? (
          <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} />
        ) : (
          <AlertsAndLedgerCard
            notifications={notifications}
            canViewPayments={canViewPayments}
            canReconcilePayments={canReconcilePayments}
            ledger={ledger}
            onOpenFinance={() => onNavigate('payments')}
            onReconcile={onReconcile}
          />
        )}
      </div>

      {/* Bookings Queue & Financial Snapshot (when Fleet Map is shown) */}
      {hasPermission(role, 'fleet.read.own') && (
        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <RecentBookingsCard bookings={bookings} onViewAll={() => onNavigate('bookings')} />
          <AlertsAndLedgerCard
            notifications={notifications}
            canViewPayments={canViewPayments}
            canReconcilePayments={canReconcilePayments}
            ledger={ledger}
            onOpenFinance={() => onNavigate('payments')}
            onReconcile={onReconcile}
          />
        </div>
      )}

      <PilotScorecardCard pilotMetrics={pilotMetrics} />
    </div>
  );
}
