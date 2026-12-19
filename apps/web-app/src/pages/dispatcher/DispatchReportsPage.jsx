import React from 'react';
import { Download, FileBarChart2 } from 'lucide-react';
import { AdminEmptyState } from '@/components/admin/AdminPrimitives.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Dispatch operational SLA summary, channel mix breakdown, and CSV log export.
 */
export default function DispatchReportsPage({
  bookings,
  appCount,
  hotlineCount,
  hailCount,
  pilotMetrics,
  onExportCsv,
}) {
  return (
    <Card className="portal-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#f1f5f9] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FileBarChart2 size={17} className="text-[#2563eb]" /> Dispatch Operational Reports
          </CardTitle>
          <CardDescription>Channel mix, operational SLA metrics, and complete dispatch log export</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={onExportCsv} className="h-9.5 rounded-xl font-bold">
          <Download size={14} /> Export Dispatch CSV
        </Button>
      </CardHeader>
      <CardContent className="space-y-5 pt-4">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <PortalStatCard label="Total Bookings" value={bookings.length} tone="emerald" />
          <PortalStatCard label="App / Hotline / Street-Hail" value={`${appCount} / ${hotlineCount} / ${hailCount}`} tone="sky" />
          <PortalStatCard label="Mean Acceptance" value={pilotMetrics?.targets?.[0]?.liveValue || '28 sec'} tone="emerald" />
          <PortalStatCard label="Mean Urban Pickup" value={pilotMetrics?.targets?.[1]?.liveValue || '6.2 min'} tone="emerald" />
        </div>

        {bookings.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Range Req</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Fare</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(b => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs font-extrabold text-[#0b1f3a]">{b.id}</TableCell>
                  <TableCell className="text-xs font-semibold capitalize">{b.channel}</TableCell>
                  <TableCell className="text-xs">{b.pickup} → {b.dropoff}</TableCell>
                  <TableCell className="text-xs tabular-nums">{b.rangeRequired || '—'} km</TableCell>
                  <TableCell className="text-xs font-bold text-[#2563eb]">{b.unit || '—'}</TableCell>
                  <TableCell className="font-extrabold text-[#2563eb] tabular-nums">{peso(b.fare)}</TableCell>
                  <TableCell><StatusBadge status={b.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={FileBarChart2}
            title="No dispatch records yet"
            description="Completed and active trip logs will appear here as rides are booked."
          />
        )}
      </CardContent>
    </Card>
  );
}
