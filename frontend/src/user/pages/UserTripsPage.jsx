import React from 'react';
import { CalendarClock, Route } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Passenger Trip History & Scheduled Rides page with status filtering.
 */
export default function UserTripsPage({
  passengerTrips,
  activeTripCount,
  tripFilter,
  setTripFilter,
  onTrackLive,
  onCancelBooking,
}) {
  const filteredTrips = passengerTrips.filter(item => {
    if (tripFilter === 'active') return ['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status);
    if (tripFilter === 'completed') return item.status === 'completed';
    return true;
  });

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#64748b]">YOUR RIDES</div>
          <h2 className="mt-0.5 text-xl font-extrabold text-[#0b1f3a]">Trips & Scheduled</h2>
        </div>
        <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10px] font-bold text-[#2563eb] tabular-nums">
          {passengerTrips.length} rides
        </span>
      </div>

      <div className="flex gap-1.5">
        {[
          { id: 'all', label: 'All' },
          { id: 'active', label: `Active (${activeTripCount})` },
          { id: 'completed', label: 'Completed' },
        ].map(f => (
          <button
            type="button"
            key={f.id}
            onClick={() => setTripFilter(f.id)}
            className={cn(
              'rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer',
              tripFilter === f.id
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'border border-[#e2e8f0] bg-white text-[#64748b] hover:bg-[#f8fafc]',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filteredTrips.length ? filteredTrips.map(item => (
          <article key={item.id} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <InitialsAvatar name={item.driver || 'EV'} color="#2563eb" size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-[#0b1f3a]">{item.driver || 'Pending driver'}</div>
                  <div className="text-[10px] font-semibold text-[#64748b]">
                    {item.id} · {item.unit || 'EV Taxi'}
                  </div>
                </div>
              </div>
              <StatusBadge status={item.status} className="shrink-0 px-2.5 py-0.5 text-[9.5px] font-bold" />
            </div>

            {item.isScheduled && item.scheduledAtIso && (
              <div className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-[10.5px] font-bold text-indigo-800">
                <CalendarClock size={12} />
                <span>Scheduled: {new Date(item.scheduledAtIso).toLocaleString('en-PH')}</span>
              </div>
            )}

            <RouteTimeline pickup={item.pickup} dropoff={item.dropoff} compact />

            <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-2 text-[11px] text-[#64748b]">
              <span>{item.requestedAt} · {item.payment}</span>
              <strong className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(item.fare)}</strong>
            </div>

            {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status) && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onTrackLive(item.id)}
                  className="h-8 flex-1 rounded-xl text-[11px] font-bold"
                >
                  Track live
                </Button>
                {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route'].includes(item.status) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCancelBooking(item.id, 'Cancelled from trip history')}
                    className="h-8 flex-1 rounded-xl border-rose-200 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white px-4 py-10 text-center">
            <Route size={24} className="mx-auto text-[#94a3b8]" />
            <div className="mt-2 text-sm font-bold text-[#475569]">No trips in this view</div>
            <p className="mt-0.5 text-xs text-[#64748b]">Book an EV taxi on the Home tab to get started.</p>
          </div>
        )}
      </div>
    </section>
  );
}
