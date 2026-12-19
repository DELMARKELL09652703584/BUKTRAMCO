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
      {/* Compact Attention Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0f523e]">
            {reviewItems.length > 0 ? <AlertTriangle size={16} className="text-amber-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />}
          </div>
          <div>
            <div className="text-[13px] font-semibold text-slate-900">
              {reviewItems.length > 0 ? 'Items needing review today' : 'All queues clear'}
            </div>
            <div className="text-xs text-slate-500">
              {reviewItems.length > 0
                ? 'Select a queue item on the right to jump straight in.'
                : 'No pending remittances, urgent tickets, or stalled bookings.'}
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
                className="h-8 gap-1.5 rounded-xl border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0f523e]"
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
            note={`${stats.available} ready in corridor`}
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
            value="Active"
            note="Role access configured"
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

      {/* Inline Quick Action Pills (no heavy extra card wrapper) */}
      {quickActions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-slate-500">Quick actions:</span>
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <button
                type="button"
                key={action.id}
                onClick={() => onNavigate(action.id)}
                title={action.desc}
                className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-[#0f523e]/40 hover:bg-emerald-50/40 hover:text-slate-900 cursor-pointer"
              >
                <Icon size={14} className="text-[#0f523e]" />
                <span>{action.label}</span>
                {action.badge > 0 && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    {action.badge}
                  </span>
                )}
              </button>
            );
          })}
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
