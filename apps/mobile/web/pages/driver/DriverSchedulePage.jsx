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
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">CONFIRMED SCHEDULES</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Upcoming Scheduled Rides</h2>
        <div className="mt-2.5 space-y-2.5">
          {scheduledUpcoming.length ? scheduledUpcoming.map(sch => (
            <div key={sch.id} className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-white p-3.5 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <InitialsAvatar name={sch.passenger} color="#184a3a" size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#12332c]">{sch.passenger}</div>
                    <div className="text-[10px] font-semibold text-[#6b8b82]">{sch.id} · {sch.payment}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(sch.fare)}</div>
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
            <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-7 text-center">
              <CalendarClock size={22} className="mx-auto text-[#8da8a0]" />
              <div className="mt-1.5 text-xs font-bold text-[#244a42]">No confirmed scheduled rides yet</div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">ALL TRIPS</div>
            <h3 className="mt-0.5 text-base font-extrabold text-[#102924]">Booking History ({driverTrips.length})</h3>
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
                    ? 'bg-[#184a3a] text-white'
                    : 'border border-[#dce8e3] bg-white text-[#55756c]',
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
                <span className="font-extrabold text-[#12332c]">{t.id} · {t.passenger}</span>
                <StatusBadge status={t.status} className="px-2 py-0.5 text-[9px] font-bold" />
              </div>
              <RouteTimeline pickup={t.pickup} dropoff={t.dropoff} compact />
              <div className="flex items-center justify-between border-t border-[#edf3f0] pt-2 text-[10.5px] text-[#6d8c83]">
                <span>{t.scheduledAtIso ? new Date(t.scheduledAtIso).toLocaleString('en-PH') : t.requestedAt}</span>
                <strong className="text-xs font-extrabold text-[#144736] tabular-nums">
                  {peso(t.fare)} · {t.payment}
                </strong>
              </div>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-8 text-center">
              <CalendarClock size={22} className="mx-auto text-[#8da8a0]" />
              <div className="mt-1.5 text-xs font-bold text-[#244a42]">No trips match this filter</div>
              <p className="mt-0.5 text-[11px] text-[#708e85]">Switch filters above to view your completed and past bookings.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
