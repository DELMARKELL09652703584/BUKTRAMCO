import React from 'react';
import { CalendarClock } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Driver Schedule & Trip History tab listing upcoming confirmed schedules
 * and filterable completed/closed bookings.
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
    <div className="space-y-4">
      <div>
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#64748b]">CONFIRMED SCHEDULES</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#0b1f3a]">Upcoming Scheduled Rides</h2>
        <div className="mt-2.5 space-y-2.5">
          {scheduledUpcoming.length ? scheduledUpcoming.map(sch => (
            <div key={sch.id} className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-white p-3.5 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <InitialsAvatar name={sch.passenger} color="#2563eb" size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#0b1f3a]">{sch.passenger}</div>
                    <div className="text-[10px] font-semibold text-[#64748b]">{sch.id} · {sch.payment}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(sch.fare)}</div>
                  <StatusBadge status={sch.status} className="mt-0.5 px-2 py-0 text-[8.5px]" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-900">
                <CalendarClock size={13} className="shrink-0 text-indigo-600" />
                <span>{new Date(sch.scheduledAtIso).toLocaleString('en-PH')}</span>
              </div>

              <RouteTimeline pickup={sch.pickup} dropoff={sch.dropoff} compact />

              <Button
                size="sm"
                disabled={Boolean(activeRide)}
                onClick={() => onStartScheduled(sch.id)}
                className="h-9 w-full rounded-xl text-xs font-extrabold"
              >
                {activeRide ? 'Finish active ride first' : 'Start En Route'}
              </Button>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white px-4 py-7 text-center">
              <CalendarClock size={22} className="mx-auto text-[#94a3b8]" />
              <div className="mt-1.5 text-xs font-bold text-[#475569]">No confirmed scheduled rides yet</div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#64748b]">ALL TRIPS</div>
            <h3 className="mt-0.5 text-base font-extrabold text-[#0b1f3a]">Booking History ({driverTrips.length})</h3>
          </div>
          <div className="flex gap-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'completed', label: 'Done' },
              { id: 'closed', label: 'Closed' },
            ].map(f => (
              <button
                type="button"
                key={f.id}
                onClick={() => setHistoryFilter(f.id)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer',
                  historyFilter === f.id
                    ? 'bg-[#2563eb] text-white'
                    : 'border border-[#e2e8f0] bg-white text-[#64748b]',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {filteredHistory.length ? filteredHistory.map(t => (
            <div key={t.id} className="space-y-2 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#0b1f3a]">{t.id} · {t.passenger}</span>
                <StatusBadge status={t.status} className="px-2 py-0.5 text-[9px] font-bold" />
              </div>
              <RouteTimeline pickup={t.pickup} dropoff={t.dropoff} compact />
              <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-2 text-[10.5px] text-[#64748b]">
                <span>{t.scheduledAtIso ? new Date(t.scheduledAtIso).toLocaleString('en-PH') : t.requestedAt}</span>
                <strong className="text-xs font-extrabold text-[#2563eb] tabular-nums">
                  {peso(t.fare)} · {t.payment}
                </strong>
              </div>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white px-4 py-8 text-center">
              <CalendarClock size={22} className="mx-auto text-[#94a3b8]" />
              <div className="mt-1.5 text-xs font-bold text-[#475569]">No trips match this filter</div>
              <p className="mt-0.5 text-[11px] text-[#64748b]">Switch filters above to view your completed and past bookings.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
