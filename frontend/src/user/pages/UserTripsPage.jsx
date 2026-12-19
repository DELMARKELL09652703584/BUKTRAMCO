import React from 'react';
import { CalendarClock, Navigation, Route } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, formatPaymentDisplay, peso } from '@/lib/utils.js';

/**
 * Clean Passenger Trip History & Scheduled Rides page with status filter pills.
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
    if (tripFilter === 'active') return ['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status);
    if (tripFilter === 'completed') return item.status === 'completed';
    return true;
  });

  return (
    <section className="space-y-3.5">
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-slate-500">Ride History &amp; Schedules</div>
          <h2 className="font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">My Trips</h2>
        </div>
        <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-bold text-[#2563eb] tabular-nums">
          {passengerTrips.length} total
        </span>
      </div>

      {/* Segmented Filter Control */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
        {[
          { id: 'all', label: 'All Rides' },
          { id: 'active', label: `Active (${activeTripCount})` },
          { id: 'completed', label: 'Completed' },
        ].map(f => (
          <button
            type="button"
            key={f.id}
            onClick={() => setTripFilter(f.id)}
            className={cn(
              'rounded-xl py-1.5 text-[11px] font-semibold transition cursor-pointer',
              tripFilter === f.id
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0b1f3a]',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filteredTrips.length ? filteredTrips.map(item => (
          <article key={item.id} className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(11,31,58,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <InitialsAvatar name={item.driver || 'EV'} color="#2563eb" size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#0b1f3a]">{item.driver || 'Assigning driver'}</div>
                  <div className="text-[10.5px] text-slate-500">
                    {item.id} · {item.unit || 'EV Taxi'}
                  </div>
                </div>
              </div>
              <StatusBadge status={item.status} className="shrink-0 px-2.5 py-0.5 text-[10px] font-semibold" />
            </div>

            {item.isScheduled && item.scheduledAtIso && (
              <div className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-800">
                <CalendarClock size={12} />
                <span>Scheduled: {new Date(item.scheduledAtIso).toLocaleString('en-PH')}</span>
              </div>
            )}

            <RouteTimeline pickup={item.pickup} dropoff={item.dropoff} compact />

            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              <span>{item.requestedAt} · {formatPaymentDisplay(item.payment, item.cardBrand, item.cardLast4, item.gcashPhoneMasked)}</span>
              <strong className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(item.fare)}</strong>
            </div>

            {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status) && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => onTrackLive(item.id)}
                  className="h-8.5 flex-1 rounded-xl bg-[#2563eb] text-[11px] font-bold text-white hover:bg-[#1d4ed8]"
                >
                  Track Live
                </Button>
                {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route'].includes(item.status) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCancelBooking(item.id, 'Cancelled from trip history')}
                    className="h-8.5 flex-1 rounded-xl border-rose-200 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
            <Route size={24} className="mx-auto text-slate-400" />
            <div className="mt-2 text-sm font-bold text-[#0b1f3a]">No rides in this view</div>
            <p className="mt-0.5 text-xs text-slate-500">Book an electric taxi on the Home tab to get started.</p>
            {onBookRide && (
              <Button
                type="button"
                size="sm"
                onClick={onBookRide}
                className="mt-4 h-9 gap-1.5 rounded-xl bg-[#2563eb] px-4 text-xs font-bold text-white hover:bg-[#1d4ed8]"
              >
                <Navigation size={13} /> Book an EV Ride
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
