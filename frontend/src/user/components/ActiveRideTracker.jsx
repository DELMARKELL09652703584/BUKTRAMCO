import React from 'react';
import { CalendarClock, QrCode, Share2, XCircle } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

const TRIP_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver-en-route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in-progress', label: 'Trip' },
  { key: 'completed', label: 'Done' },
];

const STATUS_HEADLINES = {
  pending: 'Waiting for driver response...',
  accepted: 'Driver accepted your request',
  confirmed: 'Booking & schedule confirmed!',
  declined: 'Driver declined request',
  'driver-en-route': 'Driver is en route to pickup',
  arrived: 'Driver has arrived at pickup',
  'in-progress': 'Trip currently in progress',
};

/**
 * Live passenger booking tracker displaying step progress, corridor map,
 * declined fallback driver selection, assigned cab card, and cancellation controls.
 */
export default function ActiveRideTracker({
  trip,
  pickupPin,
  dropoffPin,
  assignedUnit,
  driverCards,
  onSelectDriver,
  onOpenQrModal,
  onCancelBooking,
}) {
  const { pushToast } = useApp();
  const currentStatus = trip.status;
  const headline = STATUS_HEADLINES[currentStatus] || 'Booking update';

  async function handleShareTrip() {
    const text = [
      `BUKTRAMCO EV Taxi Live Trip (${trip.id})`,
      `Status: ${headline}`,
      `Route: ${trip.pickup} -> ${trip.dropoff}`,
      `Driver: ${trip.driver || 'Assigning'} · EV Unit: ${trip.unit || 'Pending'} ${trip.vehiclePlate ? `(${trip.vehiclePlate})` : ''}`,
      `Estimated Fare: ₱${trip.fare} (${trip.payment})`,
      typeof window !== 'undefined' ? window.location.origin : '',
    ].filter(Boolean).join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `BUKTRAMCO Trip ${trip.id}`, text });
        return;
      } catch {
        // Fallback to clipboard copy if user dismissed native share dialog
      }
    }
    try {
      await navigator.clipboard?.writeText(text);
      pushToast('Live trip summary copied to clipboard for sharing.');
    } catch {
      pushToast(text);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(15,42,42,0.08)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-[#6a8980]">
            <span>BOOKING {trip.id}</span>
            {trip.isScheduled && <span>· SCHEDULED</span>}
          </div>
          <h3 className="mt-0.5 text-[16px] font-extrabold text-[#12332c]">{headline}</h3>
        </div>
        <StatusBadge status={currentStatus} className="shrink-0 px-2.5 py-1 text-[10px] font-bold" />
      </div>

      {trip.isScheduled && trip.scheduledAtIso && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-[11.5px] font-bold text-indigo-900">
          <CalendarClock size={14} className="shrink-0 text-indigo-600" />
          <span>Scheduled: {new Date(trip.scheduledAtIso).toLocaleString('en-PH')}</span>
        </div>
      )}

      {currentStatus === 'declined' && (
        <Alert variant="destructive" className="rounded-xl p-3">
          <AlertDescription className="text-xs">
            <strong>{trip.driver || 'Driver'}</strong> declined this request ({trip.note}). Choose another available EV driver below:
            <div className="mt-2.5 space-y-1.5">
              {driverCards.filter(d => d.eligible).slice(0, 3).map(alt => (
                <Button
                  key={alt.id}
                  size="sm"
                  variant="outline"
                  onClick={() => onSelectDriver(trip.id, alt.id)}
                  className="w-full justify-between rounded-xl bg-white text-xs text-[#183a35]"
                >
                  <span className="truncate">{alt.name} · {alt.vehicleModel} ({alt.plate})</span>
                  <span className="ml-2 shrink-0 font-extrabold text-emerald-700">Select</span>
                </Button>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <CorridorMap
        interactive={false}
        pickupPin={pickupPin}
        dropoffPin={dropoffPin}
        assignedUnit={assignedUnit}
        distanceKm={trip.distanceKm}
        overlayBanner={assignedUnit ? `${assignedUnit.id} · ${assignedUnit.plate} live` : headline}
        heightClass="h-[138px]"
      />

      <TripStepper
        steps={TRIP_STEPS}
        currentKey={currentStatus === 'accepted' ? 'confirmed' : currentStatus}
      />

      <RouteTimeline pickup={trip.pickup} dropoff={trip.dropoff} compact />

      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <InitialsAvatar
            name={trip.driver || 'EV'}
            color="#184a3a"
            size="sm"
            online={currentStatus !== 'declined'}
          />
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-[#12332c]">
              {trip.driver || 'Unassigned'}
            </div>
            <div className="truncate text-[10.5px] text-[#608077]">
              {trip.unit || 'EV'} {trip.vehicleModel ? `· ${trip.vehicleModel}` : ''} {trip.vehiclePlate ? `· ${trip.vehiclePlate}` : ''}
            </div>
          </div>
        </div>
        <Badge variant="outline" className="shrink-0 text-[10px] font-bold">
          {trip.driverResponse || 'pending'}
        </Badge>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#e3ece8] px-3.5 py-2.5 text-xs">
        <span className="font-medium text-[#608077]">Estimated fare ({trip.payment})</span>
        <span className="text-base font-extrabold text-[#144736] tabular-nums">{peso(trip.fare)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleShareTrip} className="h-9 flex-1 rounded-xl text-xs font-bold">
          <Share2 size={14} /> Share Live Trip
        </Button>
        {trip.payment === 'QR Ph' && (
          <Button type="button" variant="outline" size="sm" onClick={onOpenQrModal} className="h-9 flex-1 rounded-xl text-xs">
            <QrCode size={14} /> QR Ph Guide
          </Button>
        )}
        {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route'].includes(currentStatus) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCancelBooking(trip.id, 'Cancelled by passenger')}
            className="h-9 flex-1 rounded-xl border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
          >
            <XCircle size={14} /> Cancel booking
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
