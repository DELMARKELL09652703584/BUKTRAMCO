import React from 'react';
import { Users } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { batteryColor } from '@/lib/utils.js';

/**
 * Live driver monitoring table showing shift online state, assigned EV unit,
 * completed trip count, battery percentage, and passenger rating.
 */
export default function DriverMonitoringPage({ drivers = [] }) {
  const [query, setQuery] = React.useState('');
  const filtered = drivers.filter(d =>
    `${d.name} ${d.licenseNo} ${d.unit || ''} ${d.status}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Card className="portal-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users size={17} className="text-[#184a3a]" /> Driver Monitoring ({filtered.length})
          </CardTitle>
          <CardDescription>Live shift availability, assigned EV unit, trips completed today, and battery status</CardDescription>
        </div>
        <AdminSearchInput value={query} onChange={setQuery} placeholder="Search driver, unit, or status..." />
      </CardHeader>
      <CardContent className="pt-4">
        {filtered.length ? (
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
              {filtered.map(d => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="font-extrabold text-[#12332c]">{d.name}</div>
                    <div className="text-[11px] font-medium text-[#607f76]">{d.licenseNo}</div>
                  </TableCell>
                  <TableCell className="font-extrabold text-[#144736]">{d.unit || 'Unassigned'}</TableCell>
                  <TableCell><Badge variant={d.online ? 'success' : 'outline'}>{d.online ? 'Online' : 'Offline'}</Badge></TableCell>
                  <TableCell><StatusBadge status={d.status} /></TableCell>
                  <TableCell className="min-w-[130px]">
                    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                      <span>{d.battery}%</span>
                      <Progress
                        value={d.battery}
                        className="h-1.5 flex-1"
                        indicatorClassName={batteryColor(d.battery)}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-bold tabular-nums">{d.tripsToday}</TableCell>
                  <TableCell className="font-bold text-amber-700 tabular-nums">★ {Number(d.rating || 4.9).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={Users}
            title="No matching drivers"
            description="Clear the search filter to view all registered cooperative drivers."
            actionLabel={query ? 'Clear search' : undefined}
            onAction={query ? () => setQuery('') : undefined}
          />
        )}
      </CardContent>
    </Card>
  );
}
