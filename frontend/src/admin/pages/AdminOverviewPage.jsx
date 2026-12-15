import React from 'react';
import { AlertTriangle, CalendarClock, CarFront, Wallet } from 'lucide-react';
import AlertsAndLedgerCard from '@/admin/components/AlertsAndLedgerCard.jsx';
import BookingActivityCard from '@/admin/components/BookingActivityCard.jsx';
import PilotScorecardCard from '@/admin/components/PilotScorecardCard.jsx';
import RecentBookingsCard from '@/admin/components/RecentBookingsCard.jsx';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Operations Overview page presenting KPIs, Slide 12 scorecard,
 * 7-day booking chart, live fleet map, recent bookings, and payment alerts.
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
  canViewPayments,
  canReconcilePayments,
  onNavigate,
  onReconcile,
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard icon={CarFront} label="Active fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note={`${stats.available} available for dispatch`} tone="emerald" />
        <PortalStatCard icon={CalendarClock} label="Active bookings" value={String(stats.activeBookings)} note={`${stats.completedCount} completed trips`} tone="sky" />
        {canViewPayments && <PortalStatCard icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Completed trip ledger" tone="emerald" />}
        <PortalStatCard icon={AlertTriangle} label="Needs attention" value={String(stats.needsAttention)} note="Low charge / charging / maintenance" tone="amber" />
      </div>

      <PilotScorecardCard pilotMetrics={pilotMetrics} />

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
    </div>
  );
}
