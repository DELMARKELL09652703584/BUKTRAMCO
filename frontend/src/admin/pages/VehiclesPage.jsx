import React from 'react';
import { Plus } from 'lucide-react';
import { AddVehicleModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { batteryColor } from '@/lib/utils.js';

/**
 * Vehicle & Fleet Management page with LTFRB permit info and EV registration modal.
 */
export default function VehiclesPage() {
  const { currentUser, fleet, drivers, createVehicle, updateVehicle } = useApp();
  const canManageVehicles = hasPermission(currentUser?.role, 'fleet.manage.own');
  const [addOpen, setAddOpen] = React.useState(false);
  const [plate, setPlate] = React.useState('');
  const [model, setModel] = React.useState('BYD Dolphin');
  const [zone, setZone] = React.useState('Valencia');
  const [ltfrbCaseNo, setLtfrbCaseNo] = React.useState('RX-2026-0109');

  async function handleAdd(e) {
    e.preventDefault();
    const res = await createVehicle({ plate, model, zone, ltfrbCaseNo });
    if (res) {
      setPlate('');
      setAddOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Vehicle &amp; Fleet Management</CardTitle>
            <CardDescription>Vehicle records, driver assignment, battery range, and LTFRB Region X permit tracking</CardDescription>
          </div>
          {canManageVehicles && <Button size="sm" onClick={() => setAddOpen(true)}><Plus size={14} /> Add EV unit</Button>}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Model / Plate</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Battery &amp; Range</TableHead>
                <TableHead>LTFRB Case / Status</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fleet.map(v => (
                <TableRow key={v.id}>
                  <TableCell className="font-extrabold text-[#144736]">{v.id}</TableCell>
                  <TableCell>
                    <div className="font-bold text-[#12332c]">{v.model}</div>
                    <div className="text-[11px] font-medium text-[#6d8c83]">{v.plate} · {v.zone}</div>
                  </TableCell>
                  <TableCell>
                    <select
                      aria-label={`Assign driver for ${v.id}`}
                      value={v.driverId || ''}
                      disabled={!canManageVehicles}
                      onChange={e => updateVehicle(v.id, { driverId: e.target.value || null })}
                      className="h-8.5 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold text-[#184a3a] disabled:opacity-65"
                    >
                      <option value="">Unassigned</option>
                      {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </TableCell>
                  <TableCell className="min-w-[160px] text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold tabular-nums">
                      <span>{v.battery}%</span>
                      <span className="text-[#144736]">{v.rangeKm} km</span>
                    </div>
                    <Progress
                      value={v.battery}
                      className="mt-1 h-1.5"
                      indicatorClassName={batteryColor(v.battery)}
                    />
                    <div className="mt-0.5 text-[10px] text-[#6d8c83]">{v.location}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-bold text-[#12332c]">{v.ltfrbCaseNo}</div>
                    <div className="text-[10.5px] font-medium text-amber-700">{v.franchiseStatus}</div>
                  </TableCell>
                  <TableCell><StatusBadge status={v.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddVehicleModal
        open={addOpen}
        onOpenChange={setAddOpen}
        plate={plate}
        setPlate={setPlate}
        model={model}
        setModel={setModel}
        zone={zone}
        setZone={setZone}
        ltfrbCaseNo={ltfrbCaseNo}
        setLtfrbCaseNo={setLtfrbCaseNo}
        onSubmit={handleAdd}
      />
    </div>
  );
}
