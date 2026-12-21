import React from 'react';
import { CalendarClock, CheckCircle2, XCircle } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * High-contrast incoming ride request notification card allowing
 * instant Accept or Decline decisions in-cab.
 */
export default function IncomingRequestCard({
  request, saving,
  driverOnline,
  onAccept,
  onOpenDecline,
}) {
  return (
    <div className="driver-request-card space-y-3 rounded-2xl border-2 border-emerald-600 bg-white p-4 shadow-[0_6px_20px_-6px_rgba(37,99,235,0.22)]">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#2563eb]" />
          <span className="text-xs font-bold text-[#0b1f3a]">
            New Ride Request <span className="block font-medium text-slate-600">{request.id}</span>
          </span>
        </div>
        <StatusBadge status="pending" className="shrink-0 whitespace-nowrap px-2.5 py-0.5 text-[10px] font-semibold" />
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/75 p-3">
        <InitialsAvatar name={request.passenger} color="#087359" size="md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-[#0b1f3a]">{request.passenger}</div>
          <div className="text-[11px] font-medium text-slate-500">
            {request.isScheduled ? 'Scheduled booking' : 'Immediate pickup'}
          </div>
        </div>
        <div className="max-w-[42%] shrink-0 text-right">
          <div className="text-lg font-extrabold text-[#2563eb] tabular-nums">{peso(request.fare)}</div>
          <div className="text-[10.5px] font-semibold text-slate-500 tabular-nums">
            {request.distanceKm} km · {request.payment}
          </div>
        </div>
      </div>

      {request.scheduledAtIso && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/85 px-3 py-2 text-xs font-semibold text-indigo-900">
          <CalendarClock size={14} className="shrink-0 text-indigo-600" />
          <span>{new Date(request.scheduledAtIso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })}</span>
        </div>
      )}

      {request.offerExpiresAtIso && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11.5px] font-semibold text-amber-900">
          Respond by {new Date(request.offerExpiresAtIso).toLocaleTimeString('en-PH', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' })} PHT
        </div>
      )}

      <RouteTimeline pickup={request.pickup} dropoff={request.dropoff} compact />

      {!driverOnline && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
          Go online to accept this booking.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Button
          onClick={() => onAccept(request.id)}
          disabled={!driverOnline || saving}
          className="h-11 rounded-xl bg-[#2563eb] text-xs font-bold text-white shadow-xs hover:bg-[#1d4ed8]"
        >
          <CheckCircle2 size={15} /> Accept ride
        </Button>
        <Button
          disabled={saving}
          variant="outline"
          onClick={() => onOpenDecline(request)}
          className="h-11 rounded-xl border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
        >
          <XCircle size={15} /> Decline
        </Button>
      </div>
    </div>
  );
}
