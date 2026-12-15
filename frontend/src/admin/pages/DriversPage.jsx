import React from 'react';
import { UserPlus } from 'lucide-react';
import { AddDriverModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Driver Roster management page with EV unit assignment and shift availability toggle.
 */
export default function DriversPage() {
  const { drivers, fleet, createDriver, updateDriver, updateDriverAvailability } = useApp();
  const [addOpen, setAddOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [licenseNo, setLicenseNo] = React.useState('K02-24-');
  const [phone, setPhone] = React.useState('');
  const [unit, setUnit] = React.useState('');

  async function handleAdd(e) {
    e.preventDefault();
    const created = await createDriver({ name, licenseNo, phone, unit: unit || null });
    if (created) {
      setName('');
      setPhone('');
      setAddOpen(false);
    }
  }

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Driver Management &amp; Roster</CardTitle>
          <CardDescription>Licensed cooperative drivers, EV unit assignments, shift status, and collections</CardDescription>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}><UserPlus size={14} /> Add driver</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>License / Masked Phone</TableHead>
              <TableHead>Assigned EV</TableHead>
              <TableHead>Trips Today</TableHead>
              <TableHead>Earnings</TableHead>
              <TableHead>Shift Online</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map(d => (
              <TableRow key={d.id}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{d.name}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83]">{d.id}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <div className="font-semibold">{d.licenseNo}</div>
                  <div className="text-[10.5px] text-[#6d8c83]">{d.phoneMasked}</div>
                </TableCell>
                <TableCell>
                  <select
                    aria-label={`Vehicle for ${d.name}`}
                    value={d.unit || ''}
                    onChange={e => updateDriver(d.id, { unit: e.target.value || null })}
                    className="h-8.5 rounded-lg border border-input bg-white px-2.5 text-xs font-extrabold text-[#144736]"
                  >
                    <option value="">Unassigned</option>
                    {fleet.map(v => <option key={v.id} value={v.id}>{v.id}</option>)}
                  </select>
                </TableCell>
                <TableCell className="font-bold tabular-nums">{d.tripsToday}</TableCell>
                <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(d.earnings)}</TableCell>
                <TableCell>
                  <Switch checked={Boolean(d.online)} onCheckedChange={checked => updateDriverAvailability(d.id, checked)} />
                </TableCell>
                <TableCell><StatusBadge status={d.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <AddDriverModal
        open={addOpen}
        onOpenChange={setAddOpen}
        name={name}
        setName={setName}
        licenseNo={licenseNo}
        setLicenseNo={setLicenseNo}
        phone={phone}
        setPhone={setPhone}
        unit={unit}
        setUnit={setUnit}
        fleet={fleet}
        onSubmit={handleAdd}
      />
    </Card>
  );
}
