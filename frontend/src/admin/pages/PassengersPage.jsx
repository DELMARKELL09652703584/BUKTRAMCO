import React from 'react';
import { useApp } from '@/app/context.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { peso } from '@/lib/utils.js';

/**
 * RA 10173 privacy-masked Passenger directory summarizing ride count and fare volume.
 */
export default function PassengersPage() {
  const { bookings, governance } = useApp();
  const byPassenger = Object.values(bookings.reduce((acc, b) => {
    const key = b.passenger || 'Passenger';
    if (!acc[key]) acc[key] = { name: key, phone: b.passengerPhoneMasked || '+63 *** *** ****', trips: 0, total: 0, lastRoute: `${b.pickup} → ${b.dropoff}` };
    acc[key].trips += 1;
    acc[key].total += Number(b.fare || 0);
    return acc;
  }, {}));

  return (
    <Card className="admin-surface-card">
      <CardHeader>
        <CardTitle>Passenger directory (RA 10173 privacy-masked)</CardTitle>
        <CardDescription>Limited PII collection enforced; DPO contact: {governance.ra10173DpoContact}</CardDescription>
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
            {byPassenger.map(p => (
              <TableRow key={p.name}>
                <TableCell className="font-extrabold text-[#12332c]">{p.name}</TableCell>
                <TableCell className="text-xs text-[#607f76]">{p.phone}</TableCell>
                <TableCell className="font-bold tabular-nums">{p.trips}</TableCell>
                <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(p.total)}</TableCell>
                <TableCell className="text-xs">{p.lastRoute}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
