import React from 'react';
import { AlertTriangle, BatteryCharging, CarFront, CheckCircle2, FileCheck2, Plus, Wrench } from 'lucide-react';
import { AddVehicleModal } from '@/admin/components/AdminModals.jsx';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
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
  if (!dateStr) return { label: 'Not set', variant: 'outline', needsAttention: true };
  const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (Number.isNaN(days)) return { label: dateStr, variant: 'outline', needsAttention: false };
  if (days < 0) return { label: `Expired (${dateStr})`, variant: 'destructive', needsAttention: true };
  if (days <= 30) return { label: `Due soon (${dateStr})`, variant: 'warning', needsAttention: true };
  return { label: dateStr, variant: 'success', needsAttention: false };
}

/**
 * Vehicle & Fleet Management page with health KPI strip, searchable EV roster,
 * driver assignment, battery & mileage tracking, compliance dates, and repair logging.
 */
export default function VehiclesPage() {
  const { currentUser, adminProfile, fleet, drivers, createVehicle, updateVehicle } = useApp();
  const effectiveRole = getEffectiveRole(currentUser, adminProfile);
  const canManageVehicles = hasPermission(effectiveRole, 'fleet.manage.own')
    || hasPermission(effectiveRole, 'ev.manage.own');
  const canAssignDriver = hasPermission(effectiveRole, 'fleet.manage.own');

  const [query, setQuery] = React.useState('');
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

  const availableCount = fleet.filter(v => v.status === 'available').length;
  const activeCount = fleet.filter(v => ['on-trip', 'assigned'].includes(v.status)).length;
  const chargingCount = fleet.filter(v => ['charging', 'low-battery', 'maintenance'].includes(v.status)).length;
  const complianceAttentionCount = fleet.filter(v =>
    getExpiryStatus(v.insuranceExpiry).needsAttention || getExpiryStatus(v.registrationExpiry).needsAttention,
  ).length;

  const visibleFleet = fleet.filter(v =>
    `${v.id} ${v.plate} ${v.model} ${v.zone} ${v.driver || ''} ${v.ltfrbCaseNo || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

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
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={CarFront} label="Registered EV Units" value={fleet.length} note="Authorized cooperative fleet" tone="emerald" />
        <PortalStatCard icon={CheckCircle2} label="Available / On Trip" value={`${availableCount} / ${activeCount}`} note="Available vs actively dispatched" tone="sky" />
        <PortalStatCard icon={BatteryCharging} label="Charging / Service Hold" value={chargingCount} note="Units currently off dispatch" tone="amber" />
        <PortalStatCard
          icon={AlertTriangle}
          label="Permit / Expiry Checks"
          value={complianceAttentionCount}
          note={complianceAttentionCount > 0 ? 'Missing or due within 30 days' : 'All unit documents valid'}
          tone={complianceAttentionCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-[#0b1f3a]">Vehicle &amp; Fleet Roster ({visibleFleet.length})</CardTitle>
            <CardDescription>Assign cooperative drivers, track EV battery &amp; mileage, and update LTFRB/LTO compliance records.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSearchInput value={query} onChange={setQuery} placeholder="Search unit, plate, driver..." />
            {canAssignDriver && (
              <Button size="sm" onClick={() => setAddOpen(true)} className="h-9.5 rounded-xl bg-[#2563eb] font-semibold hover:bg-[#1d4ed8]">
                <Plus size={14} /> Add EV Unit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {visibleFleet.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit &amp; Plate</TableHead>
                  <TableHead>Assigned Driver</TableHead>
                  <TableHead>Battery &amp; Odometer</TableHead>
                  <TableHead>Insurance &amp; LTO Expiry</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Maintenance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleFleet.map(v => {
                  const insBadge = getExpiryStatus(v.insuranceExpiry);
                  const regBadge = getExpiryStatus(v.registrationExpiry);
                  return (
                    <TableRow key={v.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-[#eff6ff] px-2 py-0.5 text-xs font-bold text-[#2563eb]">{v.id}</span>
                          <span className="font-semibold text-[#0b1f3a]">{v.model}</span>
                        </div>
                        <div className="mt-1 text-[11.5px] font-medium text-slate-500">
                          {v.plate} · {v.zone} · <span className="font-semibold text-amber-700">{v.ltfrbCaseNo}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <AdminSelect
                          aria-label={`Assign driver for ${v.id}`}
                          value={v.driverId || ''}
                          disabled={!canAssignDriver}
                          onChange={e => updateVehicle(v.id, { driverId: e.target.value || null })}
                          className="h-9 w-44"
                        >
                          <option value="">Unassigned</option>
                          {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </AdminSelect>
                      </TableCell>
                      <TableCell className="min-w-[175px]">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                          <span>{v.battery}%</span>
                          <span className="text-[#2563eb]">{v.rangeKm} km range</span>
                        </div>
                        <Progress
                          value={v.battery}
                          className="mt-1.5 h-2"
                          indicatorClassName={batteryColor(v.battery)}
                        />
                        <div className="mt-1 text-[11px] font-semibold text-[#64748b] tabular-nums">
                          Odometer: {Number(v.odometerKm || 0).toLocaleString()} km
                        </div>
                      </TableCell>
                      <TableCell className="space-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="w-8 text-[10.5px] font-bold text-[#64748b]">INS</span>
                          <Badge variant={insBadge.variant} className="px-2 py-0.5 text-[10.5px] font-bold">{insBadge.label}</Badge>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-8 text-[10.5px] font-bold text-[#64748b]">REG</span>
                          <Badge variant={regBadge.variant} className="px-2 py-0.5 text-[10.5px] font-bold">{regBadge.label}</Badge>
                        </div>
                      </TableCell>
                      <TableCell><StatusBadge status={v.status} /></TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openSpecsModal(v)}
                          className="h-8.5 gap-1.5 rounded-xl border-[#e2e8f0] text-xs font-bold text-[#2563eb]"
                        >
                          <FileCheck2 size={13} />
                          {canManageVehicles ? 'Specs & Repairs' : 'Inspect'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <AdminEmptyState
              icon={CarFront}
              title="No EV units match your search"
              description="Clear the search filter or register a new electric taxi unit."
              actionLabel="Clear search"
              onAction={() => setQuery('')}
            />
          )}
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
            <DialogTitle className="flex items-center gap-2"><Wrench size={17} className="text-[#2563eb]" /> {specTarget?.id} Compliance, Odometer &amp; Repairs</DialogTitle>
            <DialogDescription>{specTarget?.model} · {specTarget?.plate}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSpecs} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Current Odometer (km)</Label>
                <Input type="number" min="0" value={odometerKm} onChange={e => setOdometerKm(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9.5 text-xs font-bold tabular-nums" />
              </div>
              <div>
                <Label>Last Inspection Date</Label>
                <Input type="date" value={lastInspectionAt} onChange={e => setLastInspectionAt(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9.5 text-xs" />
              </div>
              <div>
                <Label>Insurance Expiry</Label>
                <Input type="date" value={insuranceExpiry} onChange={e => setInsuranceExpiry(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9.5 text-xs" />
              </div>
              <div>
                <Label>LTO / OR-CR Expiry</Label>
                <Input type="date" value={registrationExpiry} onChange={e => setRegistrationExpiry(e.target.value)} disabled={!canManageVehicles} className="mt-1 h-9.5 text-xs" />
              </div>
            </div>

            {canManageVehicles && (
              <div className="space-y-2.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                <div className="font-extrabold text-[#0b1f3a]">Log Maintenance / Repair Entry (Optional)</div>
                <Input value={repairNotes} onChange={e => setRepairNotes(e.target.value)} placeholder="e.g. Tire rotation & brake pad check" className="h-9 bg-white text-xs" />
                <div className="grid grid-cols-2 gap-2.5">
                  <Input value={repairShop} onChange={e => setRepairShop(e.target.value)} placeholder="Service shop" className="h-9 bg-white text-xs" />
                  <Input type="number" min="0" value={repairCost} onChange={e => setRepairCost(e.target.value)} placeholder="Cost ₱" className="h-9 bg-white text-xs tabular-nums" />
                </div>
              </div>
            )}

            {(specTarget?.repairHistory || []).length > 0 && (
              <div className="max-h-36 space-y-1.5 overflow-y-auto border-t border-border pt-2.5">
                <div className="font-extrabold text-[#0b1f3a]">Recorded Repair History</div>
                {specTarget.repairHistory.map(r => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg bg-[#f8fafc] px-3 py-2 text-xs">
                    <span className="truncate font-medium text-[#475569]">{r.notes} · {r.serviceProvider}</span>
                    <span className="ml-2 shrink-0 font-bold text-[#2563eb] tabular-nums">{peso(r.costPhp)}</span>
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
