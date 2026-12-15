import React from 'react';
import { ShieldCheck, UserRound, Wallet } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { peso } from '@/lib/utils.js';

/**
 * RA 10173 privacy-masked Passenger directory combining registered accounts and trip summaries.
 */
export default function PassengersPage() {
  const { bookings, users, governance } = useApp();
  const [query, setQuery] = React.useState('');

  const directory = React.useMemo(() => {
    const map = new Map();
    (users || []).filter(u => u.role === 'passenger').forEach(u => {
      const key = u.fullName || u.email || u.id;
      map.set(key.toLowerCase(), {
        name: u.fullName || 'Passenger',
        email: u.email || '',
        phone: u.phoneMasked || '+63 *** *** ****',
        trips: 0,
        total: 0,
        lastRoute: 'No rides booked yet',
      });
    });

    (bookings || []).forEach(b => {
      const name = b.passenger || 'Passenger';
      const key = name.toLowerCase();
      const existing = map.get(key) || {
        name,
        email: '',
        phone: b.passengerPhoneMasked || '+63 *** *** ****',
        trips: 0,
        total: 0,
        lastRoute: `${b.pickup} → ${b.dropoff}`,
      };
      existing.trips += 1;
      existing.total += Number(b.fare || 0);
      existing.lastRoute = `${b.pickup} → ${b.dropoff}`;
      map.set(key, existing);
    });

    return Array.from(map.values());
  }, [bookings, users]);

  const filtered = directory.filter(p =>
    `${p.name} ${p.email} ${p.lastRoute}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const totalTrips = directory.reduce((sum, p) => sum + p.trips, 0);
  const totalFares = directory.reduce((sum, p) => sum + p.total, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <PortalStatCard icon={UserRound} label="Registered Riders" value={directory.length} note="Passenger app & booking accounts" tone="emerald" />
        <PortalStatCard icon={Wallet} label="Cumulative Fares" value={peso(totalFares)} note={`${totalTrips} recorded trips`} tone="sky" />
        <PortalStatCard icon={ShieldCheck} label="RA 10173 Protection" value="Masked" note={`DPO: ${governance.ra10173DpoContact}`} tone="emerald" />
      </div>

      <Alert className="rounded-2xl border-[#d6e7df] bg-[#f4faf7]">
        <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
        <AlertDescription className="text-xs font-medium text-[#224b40]">
          Passenger mobile numbers are automatically masked in compliance with the <strong>Data Privacy Act (RA 10173)</strong>.
        </AlertDescription>
      </Alert>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
          <div>
            <CardTitle>Passenger Directory ({filtered.length})</CardTitle>
            <CardDescription>Registered riders, masked contacts, trip counts, and recent routes.</CardDescription>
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
                  <TableHead>Latest Route</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(p => (
                  <TableRow key={`${p.name}-${p.email}`}>
                    <TableCell>
                      <div className="font-bold text-[#102924]">{p.name}</div>
                      {p.email && <div className="text-[11.5px] font-medium text-[#607f76]">{p.email}</div>}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-[#5d7c73]">{p.phone}</TableCell>
                    <TableCell className="font-bold tabular-nums">{p.trips}</TableCell>
                    <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(p.total)}</TableCell>
                    <TableCell className="text-xs font-medium text-[#3b5e54]">{p.lastRoute}</TableCell>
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
    </div>
  );
}
