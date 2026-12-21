import React from 'react';
import { CalendarClock, Navigation, Route } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { formatPaymentDisplay, peso } from '@/lib/utils.js';

/**
 * Clean Passenger Trip History & Scheduled Rides page with responsive layout
 * and filter controls consistent across mobile, tablet, and desktop.
 */
export default function UserTripsPage({
  passengerTrips,
  activeTripCount,
  tripFilter,
  setTripFilter,
  onTrackLive,
  onCancelBooking,
  onBookRide,
}) {
  const filteredTrips = passengerTrips.filter(item => {
    if (tripFilter === 'active') return ['pending', 'accepted', 'confirmed', 'declined', 'timed_out', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status);
    if (tripFilter === 'completed') return item.status === 'completed';
    return true;
  });

  return (
    <section className="ev-wide">
      <div className="ev-row ev-title">
        <div>
          <h1>My trips</h1>
          <p>Active rides, schedules and completed receipts.</p>
        </div>
        <span className="rounded-full bg-[#e7f6ef] px-3 py-1 text-xs font-bold text-[#087359] tabular-nums">
          {passengerTrips.length} total
        </span>
      </div>

      <div className="ev-switch max-w-md" role="group" aria-label="Filter trips" style={{ marginBottom: 20 }}>
        {[
          { id: 'all', label: 'All Rides' },
          { id: 'active', label: `Active (${activeTripCount})` },
          { id: 'completed', label: 'Completed' },
        ].map(f => (
          <button
            type="button"
            key={f.id}
            aria-pressed={tripFilter === f.id}
            onClick={() => setTripFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filteredTrips.length ? (
        <div className="ev-grid">
          {filteredTrips.map(item => (
            <article key={item.id} className="ev-panel ev-stack">
              <div className="ev-row">
                <div className="flex min-w-0 items-center gap-2.5">
                  <InitialsAvatar name={item.driver || 'EV'} color="#087359" size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#103e37]">{item.driver || 'Assigning driver'}</div>
                    <div className="text-xs text-[#506c66]">
                      {item.id} · {item.unit || 'EV Taxi'}
                    </div>
                  </div>
                </div>
                <StatusBadge status={item.status} className="shrink-0 px-2.5 py-0.5 text-xs font-semibold" />
              </div>

              {item.isScheduled && item.scheduledAtIso && (
                <div className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800">
                  <CalendarClock size={14} className="shrink-0" />
                  <span>Scheduled: {new Date(item.scheduledAtIso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>
              )}

              <RouteTimeline pickup={item.pickup} dropoff={item.dropoff} compact />

              <div className="ev-row border-t border-[#e4ebe8] pt-3">
                <span className="text-xs text-[#506c66]">
                  {item.requestedAt} · {formatPaymentDisplay(item.payment, item.cardBrand, item.cardLast4, item.gcashPhoneMasked)}
                </span>
                <strong className="text-base font-extrabold text-[#087359] tabular-nums">{peso(item.fare)}</strong>
              </div>

              {['pending', 'accepted', 'confirmed', 'declined', 'timed_out', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status) && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onTrackLive(item.id)}
                    className="ev-primary flex-1"
                  >
                    View ride
                  </button>
                  {['pending', 'accepted', 'confirmed', 'declined', 'timed_out', 'driver-en-route'].includes(item.status) && (
                    <button
                      type="button"
                      onClick={() => onCancelBooking(item.id, 'Cancelled from trip history')}
                      className="ev-secondary flex-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}
              {item.status === 'completed' && (
                <button type="button" className="ev-link text-left" onClick={() => onTrackLive(item.id)}>
                  View receipt
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="ev-panel text-center py-10 max-w-lg mx-auto">
          <Route size={28} className="mx-auto text-[#506c66]" />
          <h2 className="mt-3">No rides in this view</h2>
          <p className="mt-1">Book an electric taxi on the Home tab to get started.</p>
          {onBookRide && (
            <button
              type="button"
              onClick={onBookRide}
              className="ev-primary mt-5"
            >
              <Navigation size={15} /> Book an EV Ride
            </button>
          )}
        </div>
      )}
    </section>
  );
}
