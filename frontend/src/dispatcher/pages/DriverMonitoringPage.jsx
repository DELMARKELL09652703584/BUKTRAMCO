import React from 'react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Live driver monitoring table showing shift online state, assigned EV unit,
 * completed trip count, battery percentage, and passenger rating.
 */
export default function DriverMonitoringPage({ drivers }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Driver Monitoring</CardTitle>
        <CardDescription>Live shift availability, assigned EV unit, trips completed today, and battery status</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Shift</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Battery</TableHead>
              <TableHead>Trips Today</TableHead>
              <TableHead>Rating</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map(d => (
              <TableRow key={d.id}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{d.name}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83]">{d.licenseNo}</div>
                </TableCell>
                <TableCell className="font-extrabold text-[#144736]">{d.unit || 'None'}</TableCell>
                <TableCell><Badge variant={d.online ? 'success' : 'outline'}>{d.online ? 'Online' : 'Offline'}</Badge></TableCell>
                <TableCell><StatusBadge status={d.status} /></TableCell>
                <TableCell className="min-w-[130px]">
                  <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    <span>{d.battery}%</span>
                    <Progress
                      value={d.battery}
                      className="h-1.5 flex-1"
                      indicatorClassName={d.battery <= 25 ? 'bg-rose-500' : d.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                    />
                  </div>
                </TableCell>
                <TableCell className="font-bold tabular-nums">{d.tripsToday}</TableCell>
                <TableCell className="font-bold text-amber-700 tabular-nums">★ {d.rating}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
