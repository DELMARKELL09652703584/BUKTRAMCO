import React from 'react';
import { CalendarClock } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Clean Driver Schedule & Trip History tab listing upcoming confirmed schedules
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
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-slate-500">Confirmed Pickups</div>
          <h2 className="font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">Scheduled Rides</h2>
        </div>
        <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-bold text-[#2563eb] tabular-nums">
          {scheduledUpcoming.length} upcoming
        </span>
      </div>

      <div className="space-y-2.5">
          {scheduledUpcoming.length ? scheduledUpcoming.map(sch => (
            <div key={sch.id} className="space-y-2.5 rounded-2xl border border-blue-200/80 bg-white p-3.5 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <InitialsAvatar name={sch.passenger} color="#2563eb" size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[#0b1f3a]">{sch.passenger}</div>
                    <div className="text-[10.5px] text-slate-500">{sch.id} · {sch.payment}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(sch.fare)}</div>
                  <StatusBadge status={sch.status} className="mt-0.5 px-2 py-0 text-[9px] font-semibold" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-[#eff6ff] px-3 py-1.5 text-[11px] font-semibold text-[#1d4ed8]">
                <CalendarClock size={13} className="shrink-0 text-[#2563eb]" />
                <span>{new Date(sch.scheduledAtIso).toLocaleString('en-PH')}</span>
              </div>

              <RouteTimeline pickup={sch.pickup} dropoff={sch.dropoff} compact />

              <Button
                size="sm"
                disabled={Boolean(activeRide)}
                onClick={() => onStartScheduled(sch.id)}
                className="h-9.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
              >
                {activeRide ? 'Finish active ride first' : 'Start En Route'}
              </Button>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-7 text-center">
              <CalendarClock size={22} className="mx-auto text-slate-400" />
              <div className="mt-1.5 text-xs font-bold text-[#0b1f3a]">No upcoming scheduled rides</div>
            </div>
          )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Past Records</div>
            <h3 className="font-sans text-[15px] font-bold text-[#0b1f3a]">Booking History</h3>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600 tabular-nums">
            {driverTrips.length} total
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
          {[
            { id: 'all', label: 'All Rides' },
            { id: 'completed', label: 'Completed' },
            { id: 'closed', label: 'Closed' },
          ].map(f => (
            <button
              type="button"
              key={f.id}
              onClick={() => setHistoryFilter(f.id)}
              className={cn(
                'rounded-xl py-1.5 text-[11px] font-semibold transition cursor-pointer',
                historyFilter === f.id
                  ? 'bg-[#2563eb] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0b1f3a]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filteredHistory.length ? filteredHistory.map(t => (
            <div key={t.id} className="space-y-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0b1f3a]">{t.id} · {t.passenger}</span>
                <StatusBadge status={t.status} className="px-2 py-0.5 text-[9.5px] font-semibold" />
              </div>
              <RouteTimeline pickup={t.pickup} dropoff={t.dropoff} compact />
              <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[10.5px] text-slate-500">
                <span>{t.scheduledAtIso ? new Date(t.scheduledAtIso).toLocaleString('en-PH') : t.requestedAt}</span>
                <strong className="text-xs font-extrabold text-[#2563eb] tabular-nums">
                  {peso(t.fare)} · {t.payment}
                </strong>
              </div>
            </div>
          )) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center">
              <CalendarClock size={22} className="mx-auto text-slate-400" />
              <div className="mt-1.5 text-xs font-bold text-[#0b1f3a]">No trips match this filter</div>
              <p className="mt-0.5 text-[11px] text-slate-500">Switch filters above to view your completed and past bookings.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
