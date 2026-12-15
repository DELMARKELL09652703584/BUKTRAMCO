import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Live vehicle telemetry monitoring table across the EV fleet.
 */
export default function VehicleMonitoringPage({ fleet }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vehicle Monitoring &amp; GPS Positions</CardTitle>
        <CardDescription>Real-time EV fleet telemetry, estimated range, active trips, and location</CardDescription>
      </CardHeader>
      <CardContent>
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
            {fleet.map(v => (
              <TableRow key={v.id}>
                <TableCell className="font-extrabold text-[#144736]">{v.id}</TableCell>
                <TableCell>
                  <div className="font-bold text-[#12332c]">{v.model}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83]">{v.plate}</div>
                </TableCell>
                <TableCell className="font-medium">{v.driver}</TableCell>
                <TableCell className="min-w-[150px] text-xs">
                  <div className="flex items-center justify-between gap-2 font-bold tabular-nums">
                    <span>{v.battery}%</span>
                    <span className="text-[#144736]">{v.rangeKm} km</span>
                  </div>
                  <Progress
                    value={v.battery}
                    className="mt-1 h-1.5"
                    indicatorClassName={v.battery <= 25 ? 'bg-rose-500' : v.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                  />
                </TableCell>
                <TableCell className="text-xs">{v.location}</TableCell>
                <TableCell className="font-mono text-xs font-bold text-[#144736]">{v.tripId || '—'}</TableCell>
                <TableCell><StatusBadge status={v.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
