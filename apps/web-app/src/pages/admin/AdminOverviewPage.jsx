import React from 'react';
import {
  AlertTriangle, ArrowRight, CalendarClock, CarFront, CheckCircle2,
  LifeBuoy, ShieldCheck, Wallet,
} from 'lucide-react';
import BookingActivityCard from '@/components/admin/BookingActivityCard.jsx';
import DistributionPieCard from '@/components/admin/DistributionPieCard.jsx';
import PilotScorecardCard from '@/components/admin/PilotScorecardCard.jsx';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Operations Overview page presenting clickable KPIs,
 * attention checklist, interactive gradient BarChart + Donut/PieChart,
 * and SLA targets.
 */
export default function AdminOverviewPage({
  role,
  stats,
  pilotMetrics,
  activity,
  fleet,
  bookings = [],
  ledger = [],
  pendingRemittancesCount = 0,
  openSupportCount = 0,
  canViewPayments,
  onNavigate,
}) {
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
      {/* Slim Operational Status Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-[0_1px_2px_rgba(11,31,58,0.03)] ${
          reviewItems.length > 0
            ? 'border-amber-200/85 bg-gradient-to-r from-amber-50/75 via-white to-white'
            : 'border-emerald-200/75 bg-gradient-to-r from-emerald-50/60 via-white to-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              reviewItems.length > 0 ? 'bg-amber-100/80 text-amber-700' : 'bg-emerald-100/80 text-emerald-700'
            }`}
          >
            {reviewItems.length > 0 ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-bold text-[#0b1f3a]">
                {reviewItems.length > 0 ? 'Items needing review today' : 'All operational queues clear'}
              </span>
              {reviewItems.length > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums">
                  {reviewItems.length} action{reviewItems.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500">
              {reviewItems.length > 0
                ? 'Select a queue item on the right to review immediately.'
                : role === 'super_admin'
                  ? 'Platform configuration, user access, and governance systems online.'
                  : 'No pending remittances, urgent tickets, or charging alerts.'}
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
                className="h-8 gap-1.5 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-[#0b1f3a] shadow-2xs hover:border-[#2c63ea]/40 hover:bg-[#eff6ff] hover:text-[#2c63ea]"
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
            note={openSupportCount > 0 ? 'Requires staff response' : 'All tickets resolved'}
            tone={openSupportCount > 0 ? 'amber' : 'emerald'}
            onClick={() => onNavigate('support')}
            actionLabel="Resolve"
          />
        ) : hasPermission(role, 'ev.read.own') ? (
          <PortalStatCard
            icon={AlertTriangle}
            label="Needs Attention"
            value={String(stats.needsAttention)}
            note="Low charge / charging / hold"
            tone="amber"
            onClick={() => onNavigate('charging')}
            actionLabel="Inspect"
          />
        ) : (
          <PortalStatCard
            icon={ShieldCheck}
            label="System Governance"
            value="Active"
            note="Audit, backups & config ready"
            tone="emerald"
            onClick={() => onNavigate('settings')}
            actionLabel="Settings"
          />
        )}
      </div>

      {/* Symmetrical Analytics Row: Gradient Bar Chart + Interactive Donut Chart */}
      <div className="grid gap-5 lg:grid-cols-2">
        <BookingActivityCard activity={activity} />
        <DistributionPieCard
          activity={activity}
          fleet={fleet}
          bookings={bookings}
          ledger={ledger}
          hasFleetPerm={hasPermission(role, 'fleet.read.own')}
          hasBookingsPerm={hasPermission(role, 'bookings.read.own')}
          canViewPayments={canViewPayments}
        />
      </div>

      <PilotScorecardCard pilotMetrics={pilotMetrics} />
    </div>
  );
}
