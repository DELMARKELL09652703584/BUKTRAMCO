import React from 'react';
import { CalendarClock } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Clean Driver Schedule & Trip History tab listing upcoming confirmed schedules
 * and filterable completed/closed bookings with responsive two-column desktop layout.
 */
export default function DriverSchedulePage({
  scheduledUpcoming,
  driverTrips,
  filteredHistory,
  historyFilter,
  setHistoryFilter,
  activeRide,
  onStartScheduled,
}) {
  return (
    <section className="ev-wide">
      <div className="ev-row ev-title">
        <div>
          <h1>Scheduled rides</h1>
          <p>Confirmed pickups and past shift records.</p>
        </div>
        <span className="rounded-full bg-[#e7f6ef] px-3 py-1 text-xs font-bold text-[#087359] tabular-nums">
          {scheduledUpcoming.length} upcoming
        </span>
      </div>

      <div className="ev-grid">
        <div className="ev-stack">
          <div className="ev-panel ev-stack">
            <h2>Upcoming pickups</h2>
            {scheduledUpcoming.length ? scheduledUpcoming.map(sch => (
              <div key={sch.id} className="space-y-2.5 rounded-2xl border border-[#dbe7e3] bg-[#fafcfb] p-3.5 text-xs">
                <div className="ev-row">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <InitialsAvatar name={sch.passenger} color="#087359" size="sm" />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#103e37]">{sch.passenger}</div>
                      <div className="text-[11px] text-[#506c66]">{sch.id} · {sch.payment}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-[#087359] tabular-nums">{peso(sch.fare)}</div>
                    <StatusBadge status={sch.status} className="mt-0.5 px-2 py-0 text-[10px] font-semibold" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl bg-[#e7f6ef] px-3 py-1.5 text-xs font-semibold text-[#087359]">
                  <CalendarClock size={14} className="shrink-0" />
                  <span>{new Date(sch.scheduledAtIso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>

                <RouteTimeline pickup={sch.pickup} dropoff={sch.dropoff} compact />

                <button
                  type="button"
                  disabled={Boolean(activeRide)}
                  onClick={() => onStartScheduled(sch.id)}
                  className="ev-primary w-full"
                >
                  {activeRide ? 'Finish active ride first' : 'Start En Route'}
                </button>
              </div>
            )) : (
              <div className="rounded-xl border border-dashed border-[#dbe7e3] bg-[#f3f7f5] px-4 py-8 text-center">
                <CalendarClock size={22} className="mx-auto text-[#506c66]" />
                <div className="mt-2 text-xs font-bold text-[#103e37]">No upcoming scheduled rides</div>
                <p className="mt-0.5 text-xs">Accepted advance bookings appear here cleanly.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ev-stack">
          <div className="ev-panel ev-stack">
            <div className="ev-row">
              <h2>Booking history</h2>
              <span className="rounded-full bg-[#f3f7f5] px-2.5 py-0.5 text-xs font-semibold text-[#506c66] tabular-nums">
                {driverTrips.length} total
              </span>
            </div>

            <div className="ev-switch" role="group" aria-label="Filter history" style={{ marginBottom: 0 }}>
              {[
                { id: 'all', label: 'All Rides' },
                { id: 'completed', label: 'Completed' },
                { id: 'closed', label: 'Closed' },
              ].map(f => (
                <button
                  type="button"
                  key={f.id}
                  aria-pressed={historyFilter === f.id}
                  onClick={() => setHistoryFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredHistory.length ? filteredHistory.map(t => (
                <div key={t.id} className="space-y-2 rounded-2xl border border-[#dbe7e3] bg-[#fafcfb] p-3.5 text-xs">
                  <div className="ev-row">
                    <span className="font-bold text-[#103e37]">{t.id} · {t.passenger}</span>
                    <StatusBadge status={t.status} className="px-2 py-0.5 text-[10px] font-semibold" />
                  </div>
                  <RouteTimeline pickup={t.pickup} dropoff={t.dropoff} compact />
                  <div className="ev-row border-t border-[#e4ebe8] pt-2 text-xs text-[#506c66]">
                    <span>{t.scheduledAtIso ? new Date(t.scheduledAtIso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }) : t.requestedAt}</span>
                    <strong className="font-extrabold text-[#087359] tabular-nums">
                      {peso(t.fare)} · {t.payment}
                    </strong>
                  </div>
                </div>
              )) : (
                <div className="rounded-xl border border-dashed border-[#dbe7e3] bg-[#f3f7f5] px-4 py-8 text-center">
                  <CalendarClock size={22} className="mx-auto text-[#506c66]" />
                  <div className="mt-1.5 text-xs font-bold text-[#103e37]">No trips match this filter</div>
                  <p className="mt-0.5 text-xs">Switch filters above to view your completed and past bookings.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
