import React from 'react';
import { CarFront } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { batteryColor } from '@/lib/utils.js';

/**
 * Live vehicle telemetry monitoring table across the EV fleet.
 */
export default function VehicleMonitoringPage({ fleet = [] }) {
  const [query, setQuery] = React.useState('');
  const filtered = fleet.filter(v =>
    `${v.id} ${v.model} ${v.plate} ${v.driver || ''} ${v.location || ''} ${v.status}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <Card className="portal-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
            <CarFront size={17} className="text-[#2563eb]" /> Vehicle Monitoring &amp; GPS Positions ({filtered.length})
          </CardTitle>
          <CardDescription>Real-time EV fleet telemetry, estimated range, active trips, and location</CardDescription>
        </div>
        <AdminSearchInput value={query} onChange={setQuery} placeholder="Search unit, plate, driver..." />
      </CardHeader>
      <CardContent className="pt-4">
        {filtered.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Model / Plate</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Battery / Range</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Active Trip</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(v => (
                <TableRow key={v.id}>
                  <TableCell>
                    <span className="inline-flex rounded-lg bg-[#eff6ff] px-2 py-0.5 text-xs font-bold text-[#2563eb]">
                      {v.id}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-[#0b1f3a]">{v.model}</div>
                    <div className="text-[11px] font-medium text-slate-500">{v.plate}</div>
                  </TableCell>
                  <TableCell className="font-medium">{v.driver || 'Unassigned'}</TableCell>
                  <TableCell className="min-w-[150px] text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold tabular-nums">
                      <span>{v.battery}%</span>
                      <span className="text-[#144736]">{v.rangeKm} km</span>
                    </div>
                    <Progress
                      value={v.battery}
                      className="mt-1 h-1.5"
                      indicatorClassName={batteryColor(v.battery)}
                    />
                  </TableCell>
                  <TableCell className="text-xs">{v.location}</TableCell>
                  <TableCell className="font-mono text-xs font-bold text-[#144736]">{v.tripId || '—'}</TableCell>
                  <TableCell><StatusBadge status={v.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={CarFront}
            title="No matching EV units"
            description="Clear the search filter to inspect the full cooperative EV fleet."
            actionLabel={query ? 'Clear search' : undefined}
            onAction={query ? () => setQuery('') : undefined}
          />
        )}
      </CardContent>
    </Card>
  );
}
