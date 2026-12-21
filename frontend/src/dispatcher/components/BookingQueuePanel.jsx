import React from 'react';
import { CalendarClock, MapPinned, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { AdminEmptyState } from '@/admin/components/AdminPrimitives.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Dispatcher booking queue panel supporting queue status filtering,
 * one-click spatial Auto-Match, and booking cancellation.
 */
export default function BookingQueuePanel({
  queueCount,
  pendingCount,
  activeTripCount,
  visibleQueue,
  queueFilter,
  setQueueFilter,
  selectedBooking,
  onSelectBooking,
  onAutoMatch,
  onExpireOffer,
  onCancelBooking,
}) {
  return (
    <Card className="portal-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-slate-100 pb-4">
        <div>
          <CardTitle>Booking Queue</CardTitle>
          <CardDescription>Incoming mobile app, hotline, and street-hail trips</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${queueCount})` },
            { id: 'pending', label: `Pending (${pendingCount})` },
            { id: 'active', label: `Active (${activeTripCount})` },
          ].map(f => (
            <button
              type="button"
              key={f.id}
              onClick={() => setQueueFilter(f.id)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer',
                queueFilter === f.id
                  ? 'bg-[#2563eb] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        {visibleQueue.length ? visibleQueue.map(b => (
          <div
            key={b.id}
            onClick={() => onSelectBooking(b.id)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && onSelectBooking(b.id)}
            className={cn(
              'dispatcher-queue-item w-full rounded-xl border p-4 text-left cursor-pointer',
              selectedBooking?.id === b.id
                ? 'border-[#2563eb] bg-[#eff6ff]/70 ring-1 ring-[#2563eb]'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#0b1f3a]">{b.id}</span>
                  <StatusBadge status={b.status} className="px-2 py-0.5 text-[11px]" />
                  {b.isReassigned && <Badge variant="secondary" className="text-[10px] font-bold text-indigo-700">Reassigned</Badge>}
                  <Badge variant="outline" className="text-[11px] font-medium capitalize">{b.channel}</Badge>
                  {b.offlineBuffered && <Badge variant="warning" className="text-[10px]">Offline synced</Badge>}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#0b1f3a]">
                  <span>{b.passenger}</span>
                  <span className="text-xs font-normal text-slate-400">· {b.requestedAt}</span>
                  {b.scheduledAtIso && (
                    <Badge variant="secondary" className="gap-1 text-[10px] font-semibold text-[#2563eb]">
                      <CalendarClock size={10} /> {new Date(b.scheduledAtIso).toLocaleDateString('en-PH')}
                    </Badge>
                  )}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  <MapPinned size={13} className="mr-1 -mt-0.5 inline text-[#2563eb]" />
                  {b.pickup} <span className="text-slate-400">→</span> {b.dropoff}
                </div>
                {b.driver && (
                  <div className="mt-1.5 text-xs font-semibold text-[#2563eb]">
                    Assigned: {b.driver} ({b.unit}) · {b.driverResponse || 'pending'}
                  </div>
                )}
              </div>
              <div className="shrink-0 space-y-1.5 text-right">
                <div className="text-base font-bold text-[#0b1f3a] tabular-nums">{peso(b.fare)}</div>
                <div className="text-[11px] font-medium text-slate-500 tabular-nums">{b.distanceKm} km · {b.payment}</div>
                {['pending', 'declined', 'timed_out'].includes(b.status) && (
                  <div className="flex flex-wrap justify-end gap-1 pt-0.5" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="secondary" onClick={() => onAutoMatch(b.id)} className="h-7 rounded-lg px-2.5 text-[10.5px] font-bold">
                      <Sparkles size={11} /> Auto-Match
                    </Button>
                    {b.status === 'pending' && b.driverId && onExpireOffer && (
                      <Button size="sm" variant="outline" onClick={() => onExpireOffer(b.id)} title="Expire timed-out driver offer" className="h-7 rounded-lg px-2 text-[10px] font-semibold text-amber-800 hover:bg-amber-50">
                        Timeout
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => onCancelBooking(b.id)} className="h-7 rounded-lg px-2 text-[10px] text-rose-700 hover:bg-rose-50">
                      <XCircle size={13} />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )) : (
          <AdminEmptyState
            icon={CalendarClock}
            title="No bookings in this queue view"
            description="Switch queue tabs or wait for incoming passenger & hotline bookings."
            actionLabel={queueFilter !== 'all' ? 'Show all queue' : undefined}
            onAction={queueFilter !== 'all' ? () => setQueueFilter('all') : undefined}
          />
        )}

        <Alert className="rounded-xl">
          <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
          <AlertDescription className="text-xs">
            Use <strong>Auto-match</strong> for nearest spatial + Range Guard matching, or select an eligible unit manually on the right.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
