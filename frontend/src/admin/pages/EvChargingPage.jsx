import React from 'react';
import { BatteryCharging, Wrench } from 'lucide-react';
import { AdminEmptyState, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * EV Charging Hubs, Charging Sessions, and Vehicle Downtime management page
 * with clear labeled forms and clean empty states.
 */
export default function EvChargingPage() {
  const {
    currentUser, adminProfile, fleet, chargingStations, chargingSessions, downtimeRecords,
    startChargingSession, completeChargingSession, logDowntime, resolveDowntime,
  } = useApp();
  const effectiveRole = getEffectiveRole(currentUser, adminProfile);
  const canManageEv = hasPermission(effectiveRole, 'ev.manage.own') || hasPermission(effectiveRole, 'charging.manage.own');
  const eligibleVehicles = fleet.filter(v => !v.tripId && v.status !== 'charging');
  const [vehicleId, setVehicleId] = React.useState(eligibleVehicles[0]?.id || 'EV-02');
  const [stationId, setStationId] = React.useState(chargingStations[0]?.id || 'CHG-01');
  const [dtVehicleId, setDtVehicleId] = React.useState(fleet[0]?.id || 'EV-01');
  const [dtReason, setDtReason] = React.useState('maintenance');
  const [dtNotes, setDtNotes] = React.useState('');
  const [dtCost, setDtCost] = React.useState('');
  const [dtProvider, setDtProvider] = React.useState('');

  return (
    <div className="space-y-5">
      {/* Charging Hubs Status Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {chargingStations.map(st => {
          const pct = st.totalBays ? Math.round((st.availableBays / st.totalBays) * 100) : 0;
          return (
            <Card key={st.id} className="admin-surface-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[14px] font-bold text-[#102924]">{st.name}</div>
                  <StatusBadge status={st.status} className="shrink-0 px-2 py-0.5 text-[10px]" />
                </div>
                <div className="mt-1 text-xs font-medium text-[#5d7c73]">{st.municipality} · {st.chargerType} ({st.powerKw} kW)</div>
                <div className="mt-3.5 flex items-center justify-between text-xs font-extrabold text-[#144736] tabular-nums">
                  <span>{st.availableBays} / {st.totalBays} bays available</span>
                  <span>{pct}%</span>
                </div>
                <Progress value={pct} className="mt-1.5 h-2" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Charging Sessions Panel */}
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-4">
            <CardTitle className="flex items-center gap-2">
              <BatteryCharging size={17} className="text-[#184a3a]" /> Charging Sessions &amp; Bay Queue
            </CardTitle>
            <CardDescription>Send an idle EV unit to a charging bay and update charge completion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {canManageEv && (
              <div className="admin-toolbar-well grid gap-3 p-3.5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-[#4a6a61]">Select EV Unit</Label>
                  <AdminSelect value={vehicleId} onChange={e => setVehicleId(e.target.value)} className="w-full">
                    {eligibleVehicles.length ? eligibleVehicles.map(v => (
                      <option key={v.id} value={v.id}>{v.id} ({v.battery}%)</option>
                    )) : <option value="">No idle EVs</option>}
                  </AdminSelect>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-[#4a6a61]">Charging Hub</Label>
                  <AdminSelect value={stationId} onChange={e => setStationId(e.target.value)} className="w-full">
                    {chargingStations.filter(s => s.status !== 'maintenance').map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </AdminSelect>
                </div>
                <Button size="sm" disabled={!eligibleVehicles.length} onClick={() => startChargingSession({ vehicleId, stationId })} className="h-9.5 rounded-xl font-bold">
                  Start Charge
                </Button>
              </div>
            )}

            {chargingSessions.length ? (
              <div className="divide-y divide-[#edf3f0]">
                {chargingSessions.map(cs => (
                  <div key={cs.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                    <div>
                      <div className="text-[13px] font-bold text-[#102924]">{cs.vehicleId} @ {cs.stationName}</div>
                      <div className="mt-0.5 text-[#5d7c73] tabular-nums">
                        Start: {cs.startBatteryPct}% {cs.endBatteryPct ? `→ End: ${cs.endBatteryPct}%` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={cs.status} className="px-2 py-0.5 text-[10px]" />
                      {canManageEv && cs.status === 'charging' && (
                        <Button size="sm" variant="outline" onClick={() => completeChargingSession(cs.id, { endBatteryPct: 90 })} className="h-8 rounded-lg text-xs font-bold">
                          Mark Done (90%)
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <AdminEmptyState
                icon={BatteryCharging}
                title="No charging sessions yet"
                description="Select an idle EV unit and charging hub above to log a charge session."
              />
            )}
          </CardContent>
        </Card>

        {/* Vehicle Maintenance & Downtime Logs */}
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-4">
            <CardTitle className="flex items-center gap-2">
              <Wrench size={17} className="text-[#184a3a]" /> Vehicle Maintenance &amp; Downtime Logs
            </CardTitle>
            <CardDescription>Put an EV unit on service hold and record repair shop expenses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {canManageEv && (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!dtNotes.trim()) return;
                  logDowntime({
                    vehicleId: dtVehicleId,
                    reason: dtReason,
                    notes: dtNotes,
                    costPhp: Number(dtCost || 0),
                    serviceProvider: dtProvider,
                  });
                  setDtNotes('');
                  setDtCost('');
                  setDtProvider('');
                }}
                className="admin-toolbar-well space-y-3 p-3.5"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-[#4a6a61]">EV Unit</Label>
                    <AdminSelect value={dtVehicleId} onChange={e => setDtVehicleId(e.target.value)} className="w-full">
                      {fleet.map(v => <option key={v.id} value={v.id}>{v.id} ({v.model})</option>)}
                    </AdminSelect>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-[#4a6a61]">Hold Reason</Label>
                    <AdminSelect value={dtReason} onChange={e => setDtReason(e.target.value)} className="w-full">
                      <option value="maintenance">Maintenance</option>
                      <option value="inspection">LTFRB / LTO Inspection</option>
                      <option value="low-battery">Low Battery</option>
                    </AdminSelect>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold text-[#4a6a61]">Work Description</Label>
                  <Input value={dtNotes} onChange={e => setDtNotes(e.target.value)} placeholder="Describe maintenance or repair needed..." className="h-9.5 bg-white text-xs" required />
                </div>
                <div className="grid grid-cols-[1fr_120px_auto] items-end gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-[#4a6a61]">Shop / Provider</Label>
                    <Input value={dtProvider} onChange={e => setDtProvider(e.target.value)} placeholder="e.g. Depot Bay 1" className="h-9.5 bg-white text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-[#4a6a61]">Cost (₱)</Label>
                    <Input type="number" min="0" value={dtCost} onChange={e => setDtCost(e.target.value)} placeholder="0" className="h-9.5 bg-white text-xs tabular-nums" />
                  </div>
                  <Button type="submit" size="sm" className="h-9.5 rounded-xl font-bold">Log Hold</Button>
                </div>
              </form>
            )}

            {downtimeRecords.length ? (
              <div className="divide-y divide-[#edf3f0]">
                {downtimeRecords.map(dt => (
                  <div key={dt.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <div className="text-[13px] font-bold text-[#102924]">{dt.vehicleId} · <span className="capitalize">{dt.reason}</span></div>
                      <div className="mt-0.5 text-[#5d7c73]">{dt.notes}</div>
                    </div>
                    {dt.resolvedAt ? (
                      <Badge variant="success" className="text-[10.5px] font-bold">Resolved</Badge>
                    ) : canManageEv ? (
                      <Button size="sm" variant="outline" onClick={() => resolveDowntime(dt.id)} className="h-8 rounded-lg text-xs font-bold">Mark Resolved</Button>
                    ) : (
                      <Badge variant="warning" className="text-[10.5px] font-bold">Open Hold</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <AdminEmptyState
                icon={Wrench}
                title="No maintenance holds logged"
                description="All EV units are clear of open service holds."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
