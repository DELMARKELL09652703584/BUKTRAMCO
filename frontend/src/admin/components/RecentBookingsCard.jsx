import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Compact overview table of recent corridor bookings across all channels.
 */
export default function RecentBookingsCard({ bookings, onViewAll }) {
  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Recent bookings</CardTitle>
          <CardDescription>Digital, hotline, and street-hail channels</CardDescription>
        </div>
        <Button size="sm" variant="ghost" onClick={onViewAll} className="text-xs font-bold">
          View all ({bookings.length})
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Passenger</TableHead>
              <TableHead>Driver / EV</TableHead>
              <TableHead>Route &amp; Schedule</TableHead>
              <TableHead>Response</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.slice(0, 6).map(b => (
              <TableRow key={b.id}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{b.passenger}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83] tabular-nums">{b.id} · {b.payment} ({peso(b.fare)})</div>
                </TableCell>
                <TableCell className="text-xs">
                  <div className="font-bold text-[#1f423b]">{b.driver || 'Unassigned'}</div>
                  <div className="text-[10.5px] text-[#6d8c83]">{b.unit || '—'}</div>
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-xs text-[#4f6d64]">
                  {b.pickup} → {b.dropoff}
                  <div className="text-[10.5px] font-semibold text-indigo-700">
                    {b.scheduledAtIso ? new Date(b.scheduledAtIso).toLocaleString('en-PH') : 'Immediate'}
                  </div>
                </TableCell>
                <TableCell><StatusBadge status={b.driverResponse || 'pending'} className="px-2 py-0.5 text-[9.5px]" /></TableCell>
                <TableCell><StatusBadge status={b.status} className="px-2 py-0.5 text-[10px]" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
