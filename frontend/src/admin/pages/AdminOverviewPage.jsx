import React from 'react';
import {
  AlertTriangle, CalendarClock, CarFront, MapPinned, Receipt, ShieldCheck, UserPlus, Wallet,
} from 'lucide-react';
import AlertsAndLedgerCard from '@/admin/components/AlertsAndLedgerCard.jsx';
import BookingActivityCard from '@/admin/components/BookingActivityCard.jsx';
import PilotScorecardCard from '@/admin/components/PilotScorecardCard.jsx';
import RecentBookingsCard from '@/admin/components/RecentBookingsCard.jsx';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Operations Overview page presenting KPIs, quick first-time actions,
 * live fleet map, 7-day booking chart, recent bookings, payment alerts, and SLA targets.
 */
export default function AdminOverviewPage({
  stats,
  pilotMetrics,
  activity,
  fleet,
  chargingStations,
  bookings,
  notifications,
  ledger,
  pendingCount = 0,
  canViewPayments,
  canReconcilePayments,
  onNavigate,
  onReconcile,
}) {
  const quickActions = [
    { id: 'drivers', label: 'Add Driver & Login', desc: 'Issue Driver App account', icon: UserPlus },
    { id: 'vehicles', label: 'Manage EV Units', desc: 'Assign plates & permits', icon: CarFront },
    { id: 'map', label: 'Open Live Map', desc: 'Track vehicles & bays', icon: MapPinned },
    ...(canViewPayments ? [{
      id: 'payments',
      label: 'Verify Payments',
      desc: pendingCount > 0 ? `${pendingCount} awaiting check` : 'All settlements clear',
      icon: Receipt,
      badge: pendingCount,
    }] : []),
    { id: 'users', label: 'Staff & RBAC', desc: 'Manage all accounts', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard icon={CarFront} label="Active fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note={`${stats.available} available for dispatch`} tone="emerald" />
        <PortalStatCard icon={CalendarClock} label="Active bookings" value={String(stats.activeBookings)} note={`${stats.completedCount} completed trips`} tone="sky" />
        {canViewPayments && <PortalStatCard icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Completed trip ledger" tone="emerald" />}
        <PortalStatCard icon={AlertTriangle} label="Needs attention" value={String(stats.needsAttention)} note="Low charge / charging / maintenance" tone="amber" />
      </div>

      {/* Quick Actions Bar for First-Time Users */}
      <div className="rounded-2xl border border-emerald-950/[0.08] bg-white p-3.5 shadow-[0_4px_18px_-6px_rgba(15,42,42,0.06)]">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#5c7c73]">
            Quick Actions
          </span>
          <span className="text-[11px] font-medium text-[#7c9990]">
            One-click shortcuts for daily cooperative tasks
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <button
                type="button"
                key={action.id}
                onClick={() => onNavigate(action.id)}
                className="group flex items-center gap-3 rounded-xl border border-[#e2ece7] bg-[#f8fbfa] px-3 py-2.5 text-left transition hover:border-[#184a3a]/30 hover:bg-[#eef7f2] cursor-pointer"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#184a3a] shadow-xs ring-1 ring-emerald-950/5 transition group-hover:bg-[#184a3a] group-hover:text-white">
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-extrabold text-[#12332c]">{action.label}</span>
                    {action.badge > 0 && (
                      <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-800">
                        {action.badge}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10.5px] font-medium text-[#608077]">{action.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <BookingActivityCard activity={activity} />
        <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} />
      </div>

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

      <PilotScorecardCard pilotMetrics={pilotMetrics} />
    </div>
  );
}
