import React from 'react';
import { BatteryCharging, Wrench } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * EV Charging Hubs, Charging Sessions, and Vehicle Downtime management page (Slide 7).
 */
export default function EvChargingPage() {
  const {
    currentUser, fleet, chargingStations, chargingSessions, downtimeRecords,
    startChargingSession, completeChargingSession, logDowntime, resolveDowntime,
  } = useApp();
  const canManageEv = hasPermission(currentUser?.role, 'ev.manage.own') || hasPermission(currentUser?.role, 'charging.manage.own');
  const [vehicleId, setVehicleId] = React.useState('EV-02');
  const [stationId, setStationId] = React.useState('CHG-01');
  const [dtVehicleId, setDtVehicleId] = React.useState('EV-01');
  const [dtReason, setDtReason] = React.useState('maintenance');
  const [dtNotes, setDtNotes] = React.useState('');
  const [dtCost, setDtCost] = React.useState('');
  const [dtProvider, setDtProvider] = React.useState('');

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {chargingStations.map(st => {
          const pct = st.totalBays ? Math.round((st.availableBays / st.totalBays) * 100) : 0;
          return (
            <Card key={st.id} className="admin-surface-card">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-extrabold text-[#12332c]">{st.name}</div>
                  <StatusBadge status={st.status} className="shrink-0 px-2 py-0.5 text-[9.5px]" />
                </div>
                <div className="mt-1 text-xs font-medium text-[#607f76]">{st.municipality} · {st.chargerType} ({st.powerKw} kW)</div>
                <div className="mt-3 flex items-center justify-between text-xs font-extrabold text-[#144736] tabular-nums">
                  <span>{st.availableBays} / {st.totalBays} bays free</span>
                  <span>{pct}%</span>
                </div>
                <Progress value={pct} className="mt-1.5 h-1.5" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><BatteryCharging size={18} className="text-[#184a3a]" /> Charging Sessions &amp; Bay Queue</CardTitle>
            <CardDescription>Coordinate EV charging stops and update battery state</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManageEv && (
              <div className="flex flex-wrap gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
                <select value={vehicleId} onChange={e => setVehicleId(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold">
                  {fleet.filter(v => !v.tripId && v.status !== 'charging').map(v => <option key={v.id} value={v.id}>{v.id} ({v.battery}%)</option>)}
                </select>
                <select value={stationId} onChange={e => setStationId(e.target.value)} className="h-9 flex-1 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold">
                  {chargingStations.filter(s => s.status !== 'maintenance').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <Button size="sm" onClick={() => startChargingSession({ vehicleId, stationId })}>Start charge</Button>
              </div>
            )}
            <div className="divide-y divide-[#edf3f0]">
              {chargingSessions.map(cs => (
                <div key={cs.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <div className="font-extrabold text-[#12332c]">{cs.vehicleId} @ {cs.stationName}</div>
                    <div className="text-[#607f76] tabular-nums">Start: {cs.startBatteryPct}% {cs.endBatteryPct ? `→ End: ${cs.endBatteryPct}%` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={cs.status} className="px-2 py-0.5 text-[9.5px]" />
                    {canManageEv && cs.status === 'charging' && (
                      <Button size="sm" variant="outline" onClick={() => completeChargingSession(cs.id, { endBatteryPct: 90 })} className="h-7 text-[11px]">
                        Finish (90%)
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Wrench size={18} className="text-[#184a3a]" /> Vehicle Maintenance &amp; Downtime Logs</CardTitle>
            <CardDescription>Track charging holds, maintenance, and LTFRB inspections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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
                className="flex flex-wrap gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3"
              >
                <select value={dtVehicleId} onChange={e => setDtVehicleId(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold">
                  {fleet.map(v => <option key={v.id} value={v.id}>{v.id}</option>)}
                </select>
                <select value={dtReason} onChange={e => setDtReason(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold">
                  <option value="maintenance">Maintenance</option>
                  <option value="inspection">Inspection</option>
                  <option value="low-battery">Low battery</option>
                </select>
                <Input value={dtNotes} onChange={e => setDtNotes(e.target.value)} placeholder="Service or downtime details..." className="h-9 min-w-[160px] flex-1 text-xs" />
                <Input value={dtProvider} onChange={e => setDtProvider(e.target.value)} placeholder="Shop / provider" className="h-9 w-28 text-xs" />
                <Input type="number" min="0" value={dtCost} onChange={e => setDtCost(e.target.value)} placeholder="Cost ₱" className="h-9 w-24 text-xs tabular-nums" />
                <Button type="submit" size="sm">Log</Button>
              </form>
            )}
            <div className="divide-y divide-[#edf3f0]">
              {downtimeRecords.map(dt => (
                <div key={dt.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <div className="font-extrabold text-[#12332c]">{dt.vehicleId} · <span className="capitalize">{dt.reason}</span></div>
                    <div className="text-[#607f76]">{dt.notes}</div>
                  </div>
                  {dt.resolvedAt ? (
                    <Badge variant="success" className="text-[9.5px]">Resolved</Badge>
                  ) : canManageEv ? (
                    <Button size="sm" variant="outline" onClick={() => resolveDowntime(dt.id)} className="h-7 text-[11px]">Resolve</Button>
                  ) : (
                    <Badge variant="warning" className="text-[9.5px]">Open Hold</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
