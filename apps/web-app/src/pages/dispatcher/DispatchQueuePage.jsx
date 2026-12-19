import React from 'react';
import BookingQueuePanel from '@/components/dispatcher/BookingQueuePanel.jsx';
import RangeGuardPanel from '@/components/dispatcher/RangeGuardPanel.jsx';

/**
 * Primary dispatch queue & EV Range Guard workspace view.
 */
export default function DispatchQueuePage({
  queueCount,
  pendingCount,
  activeTripCount,
  visibleQueue,
  queueFilter,
  setQueueFilter,
  selectedBooking,
  onSelectBooking,
  onAutoMatch,
  onCancelBooking,
  policyDraft,
  requiredRangeKm,
  units,
  manualDispatchFallback,
  fleet,
  chargingStations,
  onPolicyUpdate,
  onAssignUnit,
  onRequestOverride,
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
      <BookingQueuePanel
        queueCount={queueCount}
        pendingCount={pendingCount}
        activeTripCount={activeTripCount}
        visibleQueue={visibleQueue}
        queueFilter={queueFilter}
        setQueueFilter={setQueueFilter}
        selectedBooking={selectedBooking}
        onSelectBooking={onSelectBooking}
        onAutoMatch={onAutoMatch}
        onCancelBooking={onCancelBooking}
      />

      <RangeGuardPanel
        selectedBooking={selectedBooking}
        policyDraft={policyDraft}
        requiredRangeKm={requiredRangeKm}
        units={units}
        manualDispatchFallback={manualDispatchFallback}
        fleet={fleet}
        chargingStations={chargingStations}
        onPolicyUpdate={onPolicyUpdate}
        onAutoMatch={onAutoMatch}
        onAssignUnit={onAssignUnit}
        onRequestOverride={onRequestOverride}
      />
    </div>
  );
}
