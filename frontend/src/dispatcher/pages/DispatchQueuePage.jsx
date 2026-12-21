import React from 'react';
import BookingQueuePanel from '@/dispatcher/components/BookingQueuePanel.jsx';
import RangeGuardPanel from '@/dispatcher/components/RangeGuardPanel.jsx';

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
  onExpireOffer,
  onCancelBooking,
  policyDraft,
  requiredRangeKm,
  units,
  manualDispatchFallback,
  fleet,
  chargingStations,
  bookings,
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
        onExpireOffer={onExpireOffer}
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
        bookings={bookings}
        onPolicyUpdate={onPolicyUpdate}
        onAutoMatch={onAutoMatch}
        onAssignUnit={onAssignUnit}
        onRequestOverride={onRequestOverride}
      />
    </div>
  );
}
