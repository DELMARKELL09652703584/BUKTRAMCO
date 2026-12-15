import React from 'react';
import { Search } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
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

    return Array.from(map.values()).filter(p =>
      `${p.name} ${p.email} ${p.lastRoute}`.toLowerCase().includes(query.trim().toLowerCase()),
    );
  }, [bookings, query, users]);

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Passenger directory (RA 10173 privacy-masked)</CardTitle>
          <CardDescription>Registered riders and trip history · DPO: {governance.ra10173DpoContact}</CardDescription>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search passenger or route..."
            className="h-9 w-60 pl-8 text-xs"
          />
        </div>
      </CardHeader>
      <CardContent>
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
            {directory.length ? directory.map(p => (
              <TableRow key={`${p.name}-${p.email}`}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{p.name}</div>
                  {p.email && <div className="text-[10.5px] font-medium text-[#6d8c83]">{p.email}</div>}
                </TableCell>
                <TableCell className="text-xs text-[#607f76]">{p.phone}</TableCell>
                <TableCell className="font-bold tabular-nums">{p.trips}</TableCell>
                <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(p.total)}</TableCell>
                <TableCell className="text-xs text-[#42665b]">{p.lastRoute}</TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-xs font-medium text-[#6d8c83]">
                  No passengers match your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
