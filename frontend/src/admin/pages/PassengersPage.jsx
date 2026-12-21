import React from 'react';
import { Ban, CheckCircle2, Eye, ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * RA 10173 privacy-masked Passenger directory combining registered accounts,
 * booking history, complaints/incidents, and account restriction controls.
 */
export default function PassengersPage() {
  const { currentUser, adminProfile, bookings, users, supportTickets, governance, updateUser } = useApp();
  const actorRole = getEffectiveRole(currentUser, adminProfile);
  const canRestrictPassengers = hasPermission(actorRole, 'platform.users.manage') || hasPermission(actorRole, 'users.passenger.assist');
  const [query, setQuery] = React.useState('');
  const [selectedPassenger, setSelectedPassenger] = React.useState(null);

  const directory = React.useMemo(() => {
    const map = new Map();
    const userByKey = new Map();
    (users || []).filter(u => u.role === 'passenger').forEach(u => {
      const key = (u.fullName || u.email || u.id).toLowerCase();
      userByKey.set(u.id, u);
      map.set(key, {
        userId: u.id,
        name: u.fullName || 'Passenger',
        email: u.email || '',
        phone: u.phoneMasked || '+63 *** *** ****',
        isActive: u.isActive !== false,
        trips: 0,
        total: 0,
        lastRoute: 'No rides booked yet',
        bookingsList: [],
        ticketsList: [],
      });
    });

    (bookings || []).forEach(b => {
      const linkedUser = b.passengerUserId ? userByKey.get(b.passengerUserId) : null;
      const name = linkedUser?.fullName || b.passenger || 'Passenger';
      const key = name.toLowerCase();
      const existing = map.get(key) || {
        userId: b.passengerUserId || null,
        name,
        email: linkedUser?.email || '',
        phone: b.passengerPhoneMasked || '+63 *** *** ****',
        isActive: linkedUser ? linkedUser.isActive !== false : true,
        trips: 0,
        total: 0,
        lastRoute: `${b.pickup} → ${b.dropoff}`,
        bookingsList: [],
        ticketsList: [],
      };
      existing.trips += 1;
      existing.total += Number(b.fare || 0);
      existing.lastRoute = `${b.pickup} → ${b.dropoff}`;
      existing.bookingsList.push(b);
      map.set(key, existing);
    });

    (supportTickets || []).forEach(t => {
      if (t.requesterRole !== 'passenger') return;
      const key = (t.requesterName || '').toLowerCase();
      const existing = map.get(key);
      if (existing) existing.ticketsList.push(t);
    });

    return Array.from(map.values());
  }, [bookings, users, supportTickets]);

  const filtered = directory.filter(p =>
    `${p.name} ${p.email} ${p.lastRoute}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const totalTrips = directory.reduce((sum, p) => sum + p.trips, 0);
  const totalFares = directory.reduce((sum, p) => sum + p.total, 0);
  const inspected = selectedPassenger
    ? directory.find(d => (d.userId && d.userId === selectedPassenger.userId) || d.name === selectedPassenger.name) || selectedPassenger
    : null;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <PortalStatCard icon={UserRound} label="Registered Riders" value={directory.length} note="Passenger app & booking accounts" tone="emerald" />
        <PortalStatCard icon={Wallet} label="Cumulative Fares" value={peso(totalFares)} note={`${totalTrips} recorded trips`} tone="sky" />
        <PortalStatCard icon={ShieldCheck} label="RA 10173 Protection" value="Masked" note={`DPO: ${governance.ra10173DpoContact}`} tone="emerald" />
      </div>

      <Alert className="rounded-2xl border-[#e2e8f0] bg-[#eff6ff]">
        <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
        <AlertDescription className="text-xs font-medium text-[#475569]">
          Passenger mobile numbers are automatically masked in compliance with the <strong>Data Privacy Act (RA 10173)</strong>.
        </AlertDescription>
      </Alert>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#f1f5f9] pb-4">
          <div>
            <CardTitle>Passenger Directory ({filtered.length})</CardTitle>
            <CardDescription>Registered riders, masked contacts, trip counts, incidents, and account status.</CardDescription>
          </div>
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search passenger or route..." />
        </CardHeader>
        <CardContent className="pt-4">
          {filtered.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Passenger</TableHead>
                  <TableHead>Masked Contact</TableHead>
                  <TableHead>Trips</TableHead>
                  <TableHead>Total Fares</TableHead>
                  <TableHead>Complaints / Incidents</TableHead>
                  <TableHead>Account Status</TableHead>
                  <TableHead className="text-right">History &amp; Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(p => (
                  <TableRow key={`${p.name}-${p.email}`}>
                    <TableCell>
                      <div className="font-bold text-[#0b1f3a]">{p.name}</div>
                      {p.email && <div className="text-[11.5px] font-medium text-[#64748b]">{p.email}</div>}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-[#64748b]">{p.phone}</TableCell>
                    <TableCell className="font-bold tabular-nums">{p.trips}</TableCell>
                    <TableCell className="font-extrabold text-[#2563eb] tabular-nums">{peso(p.total)}</TableCell>
                    <TableCell className="text-xs font-semibold tabular-nums">
                      {p.ticketsList.length > 0 ? (
                        <Badge variant="warning">{p.ticketsList.length} case{p.ticketsList.length === 1 ? '' : 's'}</Badge>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.isActive ? 'success' : 'destructive'}>
                        {p.isActive ? 'Active' : 'Restricted'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedPassenger(p)}
                        className="h-8 gap-1 rounded-xl border-slate-200 text-xs font-semibold text-[#2563eb]"
                      >
                        <Eye size={12} /> Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <AdminEmptyState
              icon={UserRound}
              title="No passengers found"
              description="No riders matched your search query."
              actionLabel="Clear search"
              onAction={() => setQuery('')}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(inspected)} onOpenChange={open => { if (!open) setSelectedPassenger(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>{inspected?.name}</span>
              <Badge variant={inspected?.isActive ? 'success' : 'destructive'}>
                {inspected?.isActive ? 'Active Account' : 'Restricted'}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {inspected?.email || 'Walk-in / Hotline Rider'} · {inspected?.phone}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-xs">
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              <div className="font-bold text-[#0b1f3a]">Recent Booking History ({inspected?.bookingsList?.length || 0})</div>
              {inspected?.bookingsList?.length ? inspected.bookingsList.slice(0, 6).map(b => (
                <div key={b.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-[#0b1f3a]">{b.id}</span> · {b.pickup} → {b.dropoff}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-bold text-[#2563eb] tabular-nums">{peso(b.fare)}</span>
                    <StatusBadge status={b.status} className="px-1.5 py-0 text-[10px]" />
                  </div>
                </div>
              )) : <p className="text-slate-500">No bookings recorded for this passenger.</p>}
            </div>

            <div className="max-h-32 space-y-1.5 overflow-y-auto">
              <div className="font-bold text-[#0b1f3a]">Complaints &amp; Incidents ({inspected?.ticketsList?.length || 0})</div>
              {inspected?.ticketsList?.length ? inspected.ticketsList.map(t => (
                <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-amber-50/70 px-3 py-2">
                  <div className="min-w-0 truncate">
                    <span className="font-bold">{t.id}</span> · {t.subject}
                  </div>
                  <StatusBadge status={t.status} className="shrink-0 px-1.5 py-0 text-[10px]" />
                </div>
              )) : <p className="text-slate-500">No complaints or incident reports logged.</p>}
            </div>

            {canRestrictPassengers && inspected?.userId && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[11px] text-slate-500">
                  Restricting immediately blocks login and active sessions.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant={inspected.isActive ? 'outline' : 'default'}
                  onClick={() => updateUser(inspected.userId, { isActive: !inspected.isActive })}
                  className={inspected.isActive ? 'h-8.5 gap-1.5 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50' : 'h-8.5 gap-1.5 rounded-xl'}
                >
                  {inspected.isActive ? <Ban size={13} /> : <CheckCircle2 size={13} />}
                  {inspected.isActive ? 'Restrict Account' : 'Reactivate Account'}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
