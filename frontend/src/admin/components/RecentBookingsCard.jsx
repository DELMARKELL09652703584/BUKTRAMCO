import React from 'react';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { AdminEmptyState } from '@/admin/components/AdminPrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Compact overview table of recent corridor bookings across all channels.
 */
export default function RecentBookingsCard({ bookings = [], onViewAll }) {
  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div>
          <CardTitle className="text-[#0b1f3a]">Recent Bookings</CardTitle>
          <CardDescription>Latest digital app, hotline, and street-hail trips</CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={onViewAll} className="h-8.5 gap-1 rounded-xl border-slate-200 text-xs font-semibold text-[#0b1f3a]">
          View all ({bookings.length}) <ArrowRight size={12} />
        </Button>
      </CardHeader>
      <CardContent className="pt-4">
        {bookings.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Passenger &amp; Fare</TableHead>
                <TableHead>Driver / EV</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.slice(0, 6).map(b => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="font-semibold text-[#0b1f3a]">{b.passenger}</div>
                    <div className="mt-0.5 text-[11.5px] font-medium text-slate-500 tabular-nums">
                      {b.id} · {b.payment} ({peso(b.fare)})
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-semibold text-[#0b1f3a]">{b.driver || 'Unassigned'}</div>
                    <div className="text-[11px] text-slate-500">{b.unit || 'Pending unit'}</div>
                  </TableCell>
                  <TableCell className="max-w-[210px] text-xs text-slate-600">
                    <div className="truncate font-medium">{b.pickup} → {b.dropoff}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#2563eb]">
                      {b.scheduledAtIso ? new Date(b.scheduledAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Immediate'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={b.status} className="px-2 py-0.5 text-[10.5px]" />
                      <span className="text-[10.5px] font-medium text-slate-500">
                        Driver: {b.driverResponse || 'pending'}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={CalendarClock}
            title="No bookings recorded yet"
            description="New passenger, hotline, and street-hail trips will appear here in real time."
          />
        )}
      </CardContent>
    </Card>
  );
}
