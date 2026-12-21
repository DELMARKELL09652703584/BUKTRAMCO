import React from 'react';
import { BatteryCharging, LocateFixed, SlidersHorizontal, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Clean Driver EV vehicle range, GPS sync, and charging status card.
 */
export default function EvTelemetryCard({
  vehicle,
  currentBattery,
  activeCharging,
  canUpdateVehicle,
  onAdjustBattery,
  onPingGps,
  onOpenCharging,
  onStopCharging,
}) {
  const [editing, setEditing] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const battery = Number(form.get('battery'));
    setSaving(true);
    try {
      const saved = editing === 'charge'
        ? await onStopCharging(activeCharging.id, { endBatteryPct: battery, energyKwh: Number(form.get('energy')) })
        : await onAdjustBattery(vehicle.id, battery);
      if (saved) setEditing(null);
    } finally { setSaving(false); }
  }

  return (
    <div className="driver-telemetry-card rounded-2xl p-4 text-white shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200">
            <Zap size={13} className="text-[#60a5fa]" />
            <span>{vehicle?.id || 'EV Unit'} · {vehicle?.plate || 'Corridor EV'}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight tabular-nums">{currentBattery}%</span>
            <span className="text-sm font-medium text-blue-100/85 tabular-nums">
              · {vehicle?.rangeKm ?? Math.round(currentBattery * 2.3)} km range
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-300">
            {vehicle?.location || 'Valencia – Malaybalay Corridor'}
          </div>
        </div>
        <StatusBadge status={vehicle?.status || 'available'} className="shrink-0 px-2.5 py-0.5 text-[10.5px] font-semibold" />
      </div>

      <Progress
        aria-label="Battery level"
        value={currentBattery}
        className="mt-3 h-2 bg-white/15"
        indicatorClassName={currentBattery <= 25 ? 'bg-rose-400' : currentBattery <= 45 ? 'bg-amber-400' : 'bg-[#60a5fa]'}
      />

      {canUpdateVehicle && vehicle && (
        <div className="mt-3.5 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPingGps}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25 cursor-pointer"
            >
              <LocateFixed size={13} /> Update GPS
            </button>
            <button
              type="button"
              onClick={() => setEditing(editing === 'level' ? null : 'level')}
              title="Update battery level" aria-expanded={editing === 'level'}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/20 cursor-pointer"
            >
              <SlidersHorizontal size={12} /> Level
            </button>
            {activeCharging ? (
              <button
                type="button"
                onClick={() => setEditing('charge')}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] shadow-xs transition hover:bg-amber-300 cursor-pointer"
              >
                <BatteryCharging size={13} /> Stop Charge
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(vehicle.tripId || vehicle.status === 'maintenance')}
                onClick={onOpenCharging}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1d4ed8] disabled:opacity-40 cursor-pointer"
              >
                <BatteryCharging size={13} /> Log Charge
              </button>
            )}
          </div>

          {(editing === 'level' || (editing === 'charge' && activeCharging)) && (
            <form key={editing} onSubmit={submit} className="ev-stack rounded-xl bg-white p-4 text-slate-900">
              <label className="ev-field">Battery level (%)
                <input type="number" inputMode="numeric" name="battery" min={editing === 'charge' ? activeCharging.startBatteryPct : 0} max="100" required/>
              </label>
              {editing === 'charge' && <label className="ev-field">Energy delivered (kWh)
                <input type="number" inputMode="decimal" name="energy" min="0" step="0.01" max="500" required/>
              </label>}
              <button className="ev-primary" disabled={saving} type="submit">{saving ? 'Saving…' : editing === 'charge' ? 'Confirm end of charge' : 'Save battery level'}</button>
              <button className="ev-secondary" type="button" onClick={() => setEditing(null)}>Cancel</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
