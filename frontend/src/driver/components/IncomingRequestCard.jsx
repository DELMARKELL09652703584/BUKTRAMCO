import React from 'react';
import { CalendarClock, CheckCircle2, XCircle } from 'lucide-react';
import { InitialsAvatar, RouteTimeline } from '@/components/mobile/MobilePrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Incoming ride request notification card allowing the driver to Accept or Decline.
 */
export default function IncomingRequestCard({
  request,
  driverOnline,
  onAccept,
  onOpenDecline,
}) {
  return (
    <div className="driver-request-card space-y-3 rounded-2xl border-2 border-amber-300/90 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          <span className="text-xs font-extrabold tracking-tight text-[#0b1f3a]">
            New Ride Request · {request.id}
          </span>
        </div>
        <StatusBadge status="pending" className="px-2.5 py-0.5 text-[10px] font-bold" />
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] p-2.5">
        <InitialsAvatar name={request.passenger} color="#2563eb" size="md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold text-[#0b1f3a]">{request.passenger}</div>
          <div className="text-[11px] font-medium text-[#64748b]">
            {request.isScheduled ? 'Scheduled booking request' : 'Immediate pickup request'}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-lg font-extrabold text-[#2563eb] tabular-nums">{peso(request.fare)}</div>
          <div className="text-[10px] font-bold text-[#64748b] tabular-nums">
            {request.distanceKm} km · {request.payment}
          </div>
        </div>
      </div>

      {request.scheduledAtIso && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/85 px-3 py-2 text-[11.5px] font-bold text-indigo-900">
          <CalendarClock size={14} className="shrink-0 text-indigo-600" />
          <span>{new Date(request.scheduledAtIso).toLocaleString('en-PH')}</span>
        </div>
      )}

      <RouteTimeline pickup={request.pickup} dropoff={request.dropoff} compact />

      {!driverOnline && (
        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-800">
          Switch to Online in the header above to accept this request.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Button
          onClick={() => onAccept(request.id)}
          disabled={!driverOnline}
          className="h-10 rounded-xl bg-[#2563eb] text-xs font-extrabold hover:bg-[#0b1f3a]"
        >
          <CheckCircle2 size={15} /> Accept
        </Button>
        <Button
          variant="outline"
          onClick={() => onOpenDecline(request)}
          className="h-10 rounded-xl border-rose-200 text-xs font-extrabold text-rose-700 hover:bg-rose-50"
        >
          <XCircle size={15} /> Decline
        </Button>
      </div>
    </div>
  );
}
