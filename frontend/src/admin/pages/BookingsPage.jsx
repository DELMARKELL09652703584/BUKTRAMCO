import React from 'react';
import { CalendarClock, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { BookingAuditModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Centralized Booking & Trip monitoring page reusable by Admin and Super Admin.
 */
export default function BookingsPage() {
  const { currentUser, bookings, bookingStatusHistory, bookingSchedules, autoMatchBooking, cancelBooking } = useApp();
  const canDispatch = hasPermission(currentUser?.role, 'dispatch.manage.own');
  const [channelFilter, setChannelFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [inspectBooking, setInspectBooking] = React.useState(null);

  const filtered = bookings.filter(b => {
    const matchChannel = channelFilter === 'all' || b.channel === channelFilter;
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchText = `${b.id} ${b.passenger} ${b.pickup} ${b.dropoff} ${b.driver || ''} ${b.unit || ''}`.toLowerCase().includes(query.toLowerCase());
    return matchChannel && matchStatus && matchText;
  });

  const pendingCount = bookings.filter(b => b.status === 'pending').length;
  const confirmedCount = bookings.filter(b => ['accepted', 'confirmed'].includes(b.status)).length;
  const activeCount = bookings.filter(b => ['driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
  const declinedCancelledCount = bookings.filter(b => ['declined', 'cancelled'].includes(b.status)).length;

  const inspectedHistory = inspectBooking
    ? bookingStatusHistory.filter(h => h.bookingId === inspectBooking.id)
    : [];
  const inspectedSchedule = inspectBooking
    ? bookingSchedules.find(s => s.bookingId === inspectBooking.id)
    : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Clock} label="Pending Driver Response" value={pendingCount} tone="amber" />
        <PortalStatCard icon={CheckCircle2} label="Accepted / Confirmed" value={confirmedCount} tone="emerald" />
        <PortalStatCard icon={CalendarClock} label="En Route / Arrived / In Progress" value={activeCount} tone="sky" />
        <PortalStatCard icon={XCircle} label="Declined / Cancelled" value={declinedCancelledCount} tone="rose" />
      </div>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Centralized Booking Process Monitoring</CardTitle>
            <CardDescription>Full booking visibility: passenger, selected driver, vehicle, pickup, destination, schedule, status, driver response, payment &amp; timestamp</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search ID, passenger, driver..." className="h-9 w-48 text-xs" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs font-bold text-[#184a3a]">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Declined</option>
              <option value="driver-en-route">Driver En Route</option>
              <option value="arrived">Arrived</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={channelFilter} onChange={e => setChannelFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs font-bold text-[#184a3a]">
              <option value="all">All channels</option>
              <option value="app">App booking</option>
              <option value="hotline">Hotline</option>
              <option value="street-hail">Street hail</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Passenger</TableHead>
                <TableHead>Selected Driver</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Booking Status</TableHead>
                <TableHead>Driver Response</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length ? filtered.map(b => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="font-extrabold text-[#12332c]">{b.passenger}</div>
                    <div className="text-[10.5px] font-medium text-[#6d8c83]">{b.id} · {b.channel}</div>
                  </TableCell>
                  <TableCell className="text-xs font-bold text-[#1f423b]">{b.driver || 'Unassigned'}</TableCell>
                  <TableCell className="text-xs">
                    {b.unit ? (
                      <>
                        <strong className="text-[#144736]">{b.unit}</strong>
                        <div className="text-[10px] text-[#6d8c83]">{b.vehiclePlate || b.vehicleModel || ''}</div>
                      </>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">{b.pickup}</TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">{b.dropoff}</TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {b.scheduledAtIso ? (
                      <span className="font-bold text-indigo-700">{new Date(b.scheduledAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    ) : 'Now'}
                  </TableCell>
                  <TableCell><StatusBadge status={b.status} /></TableCell>
                  <TableCell>
                    <StatusBadge status={b.driverResponse || 'pending'} className="px-2 py-0.5 text-[10px]" />
                  </TableCell>
                  <TableCell className="text-xs font-bold tabular-nums">
                    {b.payment}
                    <div className="text-[10.5px] font-extrabold text-[#144736]">{peso(b.fare)}</div>
                  </TableCell>
                  <TableCell className="text-[11px] whitespace-nowrap text-[#6d8c83] tabular-nums">
                    {b.requestedAtIso ? new Date(b.requestedAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : b.requestedAt}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="outline" onClick={() => setInspectBooking(b)} className="h-7 rounded-lg px-2.5 text-[10.5px] font-bold">
                        History
                      </Button>
                      {canDispatch && ['pending', 'declined'].includes(b.status) && (
                        <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(b.id)} title="Auto-match best EV" className="h-7 rounded-lg px-2 text-[10px]">
                          <Sparkles size={11} />
                        </Button>
                      )}
                      {canDispatch && ['pending', 'accepted', 'confirmed', 'declined'].includes(b.status) && (
                        <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, 'Cancelled by admin')} title="Cancel booking" className="h-7 rounded-lg px-2 text-[10px] text-rose-700 hover:bg-rose-50">
                          <XCircle size={12} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={11} className="py-10 text-center text-xs font-medium text-[#6d8c83]">
                    No bookings match your current filter.{' '}
                    <button
                      type="button"
                      onClick={() => { setQuery(''); setStatusFilter('all'); setChannelFilter('all'); }}
                      className="font-extrabold text-[#184a3a] underline-offset-4 hover:underline cursor-pointer"
                    >
                      Clear filters
                    </button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <BookingAuditModal
        inspectBooking={inspectBooking}
        onClose={() => setInspectBooking(null)}
        inspectedSchedule={inspectedSchedule}
        inspectedHistory={inspectedHistory}
      />
    </div>
  );
}
