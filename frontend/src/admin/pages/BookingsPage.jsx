import React from 'react';
import { CalendarClock, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { BookingAuditModal } from '@/admin/components/AdminModals.jsx';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Centralized Booking & Trip monitoring page with clickable KPI stage filters,
 * unified search/filter bar, readable columns, and audit timeline inspection.
 */
export default function BookingsPage() {
  const { currentUser, adminProfile, bookings, bookingStatusHistory, bookingSchedules, autoMatchBooking, cancelBooking } = useApp();
  const canDispatch = hasPermission(getEffectiveRole(currentUser, adminProfile), 'dispatch.manage.own');
  const [channelFilter, setChannelFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [inspectBooking, setInspectBooking] = React.useState(null);

  const filtered = bookings.filter(b => {
    const matchChannel = channelFilter === 'all' || b.channel === channelFilter;
    const matchStatus = statusFilter === 'all'
      || (statusFilter === 'group_confirmed' && ['accepted', 'confirmed'].includes(b.status))
      || (statusFilter === 'group_active' && ['driver-en-route', 'arrived', 'in-progress'].includes(b.status))
      || (statusFilter === 'group_closed' && ['declined', 'timed_out', 'cancelled'].includes(b.status))
      || b.status === statusFilter;
    const matchText = `${b.id} ${b.passenger} ${b.pickup} ${b.dropoff} ${b.driver || ''} ${b.unit || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchChannel && matchStatus && matchText;
  });

  const pendingCount = bookings.filter(b => b.status === 'pending').length;
  const confirmedCount = bookings.filter(b => ['accepted', 'confirmed'].includes(b.status)).length;
  const activeCount = bookings.filter(b => ['driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
  const declinedCancelledCount = bookings.filter(b => ['declined', 'timed_out', 'cancelled'].includes(b.status)).length;

  const inspectedHistory = inspectBooking
    ? bookingStatusHistory.filter(h => h.bookingId === inspectBooking.id)
    : [];
  const inspectedSchedule = inspectBooking
    ? bookingSchedules.find(s => s.bookingId === inspectBooking.id)
    : null;

  const toggleGroupFilter = key => setStatusFilter(prev => (prev === key ? 'all' : key));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard
          icon={Clock}
          label="Pending Driver Response"
          value={pendingCount}
          note="Click to filter pending"
          tone="amber"
          active={statusFilter === 'pending'}
          onClick={() => toggleGroupFilter('pending')}
        />
        <PortalStatCard
          icon={CheckCircle2}
          label="Accepted / Confirmed"
          value={confirmedCount}
          note="Ready for pickup"
          tone="emerald"
          active={statusFilter === 'group_confirmed'}
          onClick={() => toggleGroupFilter('group_confirmed')}
        />
        <PortalStatCard
          icon={CalendarClock}
          label="En Route & In Progress"
          value={activeCount}
          note="Active rides on road"
          tone="sky"
          active={statusFilter === 'group_active'}
          onClick={() => toggleGroupFilter('group_active')}
        />
        <PortalStatCard
          icon={XCircle}
          label="Declined / Timed Out / Cancelled"
          value={declinedCancelledCount}
          note="Closed or returned to queue"
          tone="rose"
          active={statusFilter === 'group_closed'}
          onClick={() => toggleGroupFilter('group_closed')}
        />
      </div>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#f1f5f9] pb-4">
          <div>
            <CardTitle>Booking Queue &amp; Trip History ({filtered.length})</CardTitle>
            <CardDescription>Track passenger requests, assigned EVs, route progress, fares, and booking timelines.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search ID, passenger, route..."
            />
            <AdminSelect aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="group_confirmed">Accepted / Confirmed</option>
              <option value="group_active">En Route / In Progress</option>
              <option value="completed">Completed</option>
              <option value="timed_out">Timed Out</option>
              <option value="group_closed">Declined / Timed Out / Cancelled</option>
            </AdminSelect>
            <AdminSelect aria-label="Filter by channel" value={channelFilter} onChange={e => setChannelFilter(e.target.value)}>
              <option value="all">All channels</option>
              <option value="app">App booking</option>
              <option value="hotline">Hotline</option>
              <option value="street-hail">Street hail</option>
            </AdminSelect>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {filtered.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Passenger</TableHead>
                  <TableHead>Driver &amp; EV Unit</TableHead>
                  <TableHead>Route &amp; Schedule</TableHead>
                  <TableHead>Status &amp; Response</TableHead>
                  <TableHead>Fare &amp; Payment</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(b => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <div className="font-bold text-[#0b1f3a]">{b.passenger}</div>
                      <div className="mt-0.5 text-[11.5px] font-medium text-[#64748b]">
                        {b.id} · <span className="capitalize">{b.channel}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-bold text-[#0b1f3a]">{b.driver || 'Unassigned'}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                        {b.unit ? `${b.unit}${b.vehiclePlate ? ` · ${b.vehiclePlate}` : ''}` : 'No EV assigned'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[230px] text-xs">
                      <div className="truncate font-semibold text-[#0b1f3a]" title={`${b.pickup} → ${b.dropoff}`}>
                        {b.pickup} → {b.dropoff}
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-medium text-indigo-700">
                        {b.scheduledAtIso
                          ? `Scheduled: ${new Date(b.scheduledAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                          : 'Immediate pickup'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusBadge status={b.status} />
                          {b.isReassigned && <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">Reassigned</span>}
                        </div>
                        <span className="text-[11px] font-medium text-[#64748b]">
                          Driver: {b.driverResponse || 'pending'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div className="text-[13px] font-extrabold text-[#2563eb]">{peso(b.fare)}</div>
                      <div className="text-[11.5px] font-medium text-[#64748b]">{b.payment}</div>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-[#64748b] tabular-nums">
                      {b.requestedAtIso
                        ? new Date(b.requestedAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : b.requestedAt}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setInspectBooking(b)} className="h-8 rounded-lg px-2.5 text-xs font-bold">
                          Timeline
                        </Button>
                        {canDispatch && ['pending', 'declined', 'timed_out'].includes(b.status) && (
                          <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(b.id)} title="Auto-match best EV" className="h-8 rounded-lg px-2.5 text-xs font-bold">
                            <Sparkles size={12} /> Match
                          </Button>
                        )}
                        {canDispatch && ['pending', 'accepted', 'confirmed', 'declined', 'timed_out'].includes(b.status) && (
                          <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, 'Cancelled by admin')} title="Cancel booking" className="h-8 rounded-lg px-2 text-rose-700 hover:bg-rose-50">
                            <XCircle size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <AdminEmptyState
              icon={CalendarClock}
              title="No matching bookings"
              description="Try clearing your search or status filter to see all cooperative trips."
              actionLabel="Reset filters"
              onAction={() => { setQuery(''); setStatusFilter('all'); setChannelFilter('all'); }}
            />
          )}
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
