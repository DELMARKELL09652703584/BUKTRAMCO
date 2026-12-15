import React from 'react';
import { FileCheck2, Plus, Wrench } from 'lucide-react';
import { AddVehicleModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { batteryColor, peso } from '@/lib/utils.js';

function getExpiryStatus(dateStr) {
  if (!dateStr) return { label: 'Not set', variant: 'outline' };
  const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (Number.isNaN(days)) return { label: dateStr, variant: 'outline' };
  if (days < 0) return { label: `Expired (${dateStr})`, variant: 'destructive' };
  if (days <= 30) return { label: `Expiring soon (${dateStr})`, variant: 'warning' };
  return { label: `Valid · ${dateStr}`, variant: 'success' };
}

/**
 * Vehicle & Fleet Management page with LTFRB permit info, odometer mileage,
 * insurance/registration expiry alerts, repair logs, and EV registration modal.
 */
export default function VehiclesPage() {
  const { currentUser, fleet, drivers, createVehicle, updateVehicle } = useApp();
  const canManageVehicles = hasPermission(currentUser?.role, 'fleet.manage.own')
    || hasPermission(currentUser?.role, 'ev.manage.own');
  const canAssignDriver = hasPermission(currentUser?.role, 'fleet.manage.own');

  const [addOpen, setAddOpen] = React.useState(false);
  const [plate, setPlate] = React.useState('');
  const [model, setModel] = React.useState('BYD Dolphin');
  const [zone, setZone] = React.useState('Valencia');
  const [ltfrbCaseNo, setLtfrbCaseNo] = React.useState('RX-2026-0109');

  const [specTarget, setSpecTarget] = React.useState(null);
  const [odometerKm, setOdometerKm] = React.useState('0');
  const [insuranceExpiry, setInsuranceExpiry] = React.useState('');
  const [registrationExpiry, setRegistrationExpiry] = React.useState('');
  const [lastInspectionAt, setLastInspectionAt] = React.useState('');
  const [repairNotes, setRepairNotes] = React.useState('');
  const [repairCost, setRepairCost] = React.useState('');
  const [repairShop, setRepairShop] = React.useState('');

  async function handleAdd(e) {
    e.preventDefault();
    const res = await createVehicle({ plate, model, zone, ltfrbCaseNo });
    if (res) {
      setPlate('');
      setAddOpen(false);
    }
  }

  function openSpecsModal(unit) {
    setSpecTarget(unit);
    setOdometerKm(String(unit.odometerKm || 0));
    setInsuranceExpiry(unit.insuranceExpiry || '');
    setRegistrationExpiry(unit.registrationExpiry || '');
    setLastInspectionAt(unit.lastInspectionAt || '');
    setRepairNotes('');
    setRepairCost('');
    setRepairShop('');
  }

  async function handleSaveSpecs(e) {
    e.preventDefault();
    if (!specTarget) return;
    await updateVehicle(specTarget.id, {
      odometerKm: Number(odometerKm || 0),
      insuranceExpiry,
      registrationExpiry,
      lastInspectionAt,
      ...(repairNotes.trim()
        ? {
          repairEntry: {
            notes: repairNotes.trim(),
            costPhp: Number(repairCost || 0),
            serviceProvider: repairShop.trim() || 'BUKTRAMCO Depot',
          },
        }
        : {}),
    });
    setSpecTarget(null);
  }

  return (
    <div className="space-y-4">
      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Vehicle &amp; Fleet Management</CardTitle>
            <CardDescription>Vehicle records, mileage odometer, insurance &amp; registration expiry alerts, repair logs, and LTFRB permits</CardDescription>
          </div>
          {canAssignDriver && <Button size="sm" onClick={() => setAddOpen(true)}><Plus size={14} /> Add EV unit</Button>}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Model / Plate</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Battery &amp; Mileage</TableHead>
                <TableHead>Compliance &amp; Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Maintenance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fleet.map(v => {
                const insBadge = getExpiryStatus(v.insuranceExpiry);
                const regBadge = getExpiryStatus(v.registrationExpiry);
                return (
                  <TableRow key={v.id}>
                    <TableCell className="font-extrabold text-[#144736]">{v.id}</TableCell>
                    <TableCell>
                      <div className="font-bold text-[#12332c]">{v.model}</div>
                      <div className="text-[11px] font-medium text-[#6d8c83]">{v.plate} · {v.zone}</div>
                      <div className="text-[10.5px] font-semibold text-amber-700">{v.ltfrbCaseNo}</div>
                    </TableCell>
                    <TableCell>
                      <select
                        aria-label={`Assign driver for ${v.id}`}
                        value={v.driverId || ''}
                        disabled={!canAssignDriver}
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
                      <div className="mt-1 text-[10.5px] font-semibold text-[#456a60] tabular-nums">
                        Odometer: {Number(v.odometerKm || 0).toLocaleString()} km
                      </div>
                    </TableCell>
                    <TableCell className="space-y-1 text-xs">
                      <div>
                        <span className="mr-1 text-[10px] font-bold text-[#607f76]">INS:</span>
                        <Badge variant={insBadge.variant} className="px-1.5 py-0 text-[9.5px] font-bold">{insBadge.label}</Badge>
                      </div>
                      <div>
                        <span className="mr-1 text-[10px] font-bold text-[#607f76]">REG:</span>
                        <Badge variant={regBadge.variant} className="px-1.5 py-0 text-[9.5px] font-bold">{regBadge.label}</Badge>
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge status={v.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openSpecsModal(v)}
                        className="h-8 gap-1 rounded-lg text-[11px] font-bold"
                      >
                        <FileCheck2 size={12} />
                        {canManageVehicles ? 'Specs / Repairs' : 'Inspect'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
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

      <Dialog open={Boolean(specTarget)} onOpenChange={open => { if (!open) setSpecTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Wrench size={17} /> {specTarget?.id} Compliance, Odometer &amp; Repairs</DialogTitle>
            <DialogDescription>{specTarget?.model} · {specTarget?.plate}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSpecs} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label>Current Odometer (km)</Label>
                <Input type="number" min="0" value={odometerKm} onChange={e => setOdometerKm(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9 text-xs font-bold tabular-nums" />
              </div>
              <div>
                <Label>Last Inspection Date</Label>
                <Input type="date" value={lastInspectionAt} onChange={e => setLastInspectionAt(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label>Insurance Expiry</Label>
                <Input type="date" value={insuranceExpiry} onChange={e => setInsuranceExpiry(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label>LTO / OR-CR Expiry</Label>
                <Input type="date" value={registrationExpiry} onChange={e => setRegistrationExpiry(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9 text-xs" />
              </div>
            </div>

            {canManageVehicles && (
              <div className="space-y-2 rounded-xl border border-[#dfeae5] bg-[#f8fbfa] p-3">
                <div className="font-extrabold text-[#12332c]">Log Maintenance / Repair Entry (Optional)</div>
                <Input value={repairNotes} onChange={e => setRepairNotes(e.target.value)} placeholder="e.g. Tire rotation & brake pad check" className="h-8.5 bg-white text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <Input value={repairShop} onChange={e => setRepairShop(e.target.value)} placeholder="Service shop" className="h-8.5 bg-white text-xs" />
                  <Input type="number" min="0" value={repairCost} onChange={e => setRepairCost(e.target.value)} placeholder="Cost ₱" className="h-8.5 bg-white text-xs tabular-nums" />
                </div>
              </div>
            )}

            {(specTarget?.repairHistory || []).length > 0 && (
              <div className="max-h-32 space-y-1.5 overflow-y-auto border-t border-border pt-2">
                <div className="font-extrabold text-[#12332c]">Recorded Repair History</div>
                {specTarget.repairHistory.map(r => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg bg-[#f6faf8] px-2.5 py-1.5 text-[11px]">
                    <span className="truncate font-medium text-[#214a40]">{r.notes} · {r.serviceProvider}</span>
                    <span className="ml-2 shrink-0 font-bold text-[#144736] tabular-nums">{peso(r.costPhp)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSpecTarget(null)}>Close</Button>
              {canManageVehicles && <Button type="submit">Save Vehicle Records</Button>}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
