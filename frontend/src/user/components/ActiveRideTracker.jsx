import React from 'react';
import { CalendarClock, QrCode, Share2, XCircle } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Select } from '@/components/ui/select.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { formatPaymentDisplay, peso } from '@/lib/utils.js';

const USER_TRIP_STEPS = [
  { key: 'pending', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'driver-en-route', label: 'Arriving' },
  { key: 'in-progress', label: 'On Trip' },
];

function trackingHeadline(status) {
  switch (status) {
    case 'declined':
      return 'Driver Unavailable — Choose Another';
    case 'timed_out':
      return 'Driver Offer Timed Out — Dispatch Reassigning';
    case 'accepted':
    case 'confirmed':
      return 'Driver Confirmed Your Ride';
    case 'driver-en-route':
      return 'Driver Is On The Way';
    case 'arrived':
      return 'Your EV Taxi Has Arrived';
    case 'in-progress':
      return 'Heading to Destination';
    default:
      return 'Waiting for driver confirmation';
  }
}

/**
 * Real-time Passenger Active Ride Tracker displaying stepper progression,
 * live corridor map, driver card, trip sharing, and Emergency SOS.
 */
export default function ActiveRideTracker({
  trip,
  pickupPin,
  dropoffPin,
  assignedUnit,
  driverCards = [],
  onSelectDriver,
  onOpenQrModal,
  onCancelBooking,
}) {
  const { pushToast } = useApp();
  const [fallbackDriverId, setFallbackDriverId] = React.useState('');
  const currentStatus = trip.status;
  const stepKey = currentStatus === 'confirmed'
    ? 'accepted'
    : currentStatus === 'arrived'
      ? 'driver-en-route'
      : currentStatus;

  const eligibleAlternatives = driverCards.filter(d => d.eligible && d.id !== trip.driverId);

  async function handleShareTrip() {
    const shareText = `BUKTRAMCO EV Taxi (${trip.id}): ${trip.pickup} -> ${trip.dropoff} · Driver: ${trip.driver || 'Assigning'} (${trip.unit || 'EV'})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Live EV Trip ${trip.id}`, text: shareText });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        pushToast('Trip details copied.');
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    pushToast(shareText);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_16px_-4px_rgba(11,31,58,0.06)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-slate-500">Booking {trip.id}</div>
          <h3 className="mt-0.5 text-[15px] font-bold text-[#0b1f3a]">
            {trackingHeadline(currentStatus)}
          </h3>
          {trip.pickupEtaMin > 0 && <p className="ev-hint mt-1">Estimated pickup in {trip.pickupEtaMin} min · Last known location</p>}
        </div>
        <StatusBadge status={currentStatus} className="shrink-0 px-2.5 py-0.5 text-[10.5px] font-semibold" />
      </div>

      {trip.isScheduled && trip.scheduledAtIso && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-900">
          <CalendarClock size={14} className="shrink-0 text-indigo-600" />
          <span>Scheduled: {new Date(trip.scheduledAtIso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })}</span>
        </div>
      )}

      {/* Declined Alternate Driver Selector */}
      {(currentStatus === 'declined' || currentStatus === 'timed_out') && (
        <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-900">
          <div className="font-bold">
            {currentStatus === 'timed_out'
              ? 'Driver response deadline elapsed — pick another available driver or wait for Dispatch reassignment.'
              : `Previous driver declined: ${trip.declineReason || 'Unavailable'}`}
          </div>
          {eligibleAlternatives.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Select
                aria-label="Choose a replacement driver"
                value={fallbackDriverId || eligibleAlternatives[0].id}
                onChange={e => setFallbackDriverId(e.target.value)}
                className="h-10 min-w-0 flex-[1_1_190px] bg-white text-xs font-semibold"
              >
                {eligibleAlternatives.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.unit} · {d.battery}%)</option>
                ))}
              </Select>
              <Button
                type="button"
                size="sm"
                onClick={() => onSelectDriver(trip.id, fallbackDriverId || eligibleAlternatives[0].id)}
                className="h-9 shrink-0 rounded-xl bg-[#2563eb] text-xs font-bold"
              >
                Request driver
              </Button>
            </div>
          ) : (
            <p className="text-[11px] text-rose-700">
              All drivers are currently busy. You can cancel or wait for Dispatch to match a unit.
            </p>
          )}
        </div>
      )}

      <TripStepper steps={USER_TRIP_STEPS} currentKey={stepKey} />

      <CorridorMap
        interactive={false}
        pickupName={trip.pickup}
        dropoffName={trip.dropoff}
        pickupPin={pickupPin}
        dropoffPin={dropoffPin}
        assignedUnit={assignedUnit}
        distanceKm={trip.distanceKm}
        overlayBanner={assignedUnit ? `${assignedUnit.id} Last location` : 'Route preview'}
        heightClass="h-[170px]"
      />

      {/* Combined Driver & Route Strip */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-200/70 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <InitialsAvatar name={trip.driver || 'EV'} color="#087359" size="sm" online={Boolean(assignedUnit)} />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#0b1f3a]">
                {trip.driver || 'Assigning Cooperative Driver'}
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {trip.unit || 'Pending EV'} · {trip.vehiclePlate || assignedUnit?.plate || 'Metered fare'}
              </div>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(trip.fare)}</div>
            <div className="text-[10px] font-semibold text-slate-500">{formatPaymentDisplay(trip.payment, trip.cardBrand, trip.cardLast4, trip.gcashPhoneMasked)}</div>
          </div>
        </div>

        <RouteTimeline pickup={trip.pickup} dropoff={trip.dropoff} compact className="bg-transparent p-0" />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleShareTrip}
          className="h-9 flex-1 rounded-xl border-slate-200 text-xs font-semibold text-[#0b1f3a]"
        >
          <Share2 size={13} /> Share Trip
        </Button>
        {trip.payment === 'QR Ph' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenQrModal}
            className="h-9 flex-1 rounded-xl border-slate-200 text-xs font-semibold"
          >
            <QrCode size={13} /> QR Ph Guide
          </Button>
        )}
        {['pending', 'accepted', 'confirmed', 'declined', 'timed_out', 'driver-en-route'].includes(currentStatus) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCancelBooking(trip.id, 'Cancelled by passenger')}
            className="h-9 flex-1 rounded-xl border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <XCircle size={13} /> Cancel
          </Button>
        )}
      </div>

      <SosEmergencyButton
        bookingId={trip.id}
        locationLabel={`${trip.pickup} -> ${trip.dropoff}`}
      />
    </div>
  );
}
