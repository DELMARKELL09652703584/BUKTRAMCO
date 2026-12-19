import React from 'react';
import { BatteryCharging, LocateFixed, SlidersHorizontal, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Clean Driver EV vehicle range, GPS share, and charging status card.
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
  const [showSim, setShowSim] = React.useState(false);

  return (
    <div className="driver-telemetry-card rounded-2xl p-4 text-white shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200">
            <Zap size={13} className="text-emerald-300" />
            <span>{vehicle?.id || 'EV Unit'} Battery</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight tabular-nums">{currentBattery}%</span>
            <span className="text-sm font-medium text-emerald-100/90 tabular-nums">
              · {vehicle?.rangeKm ?? Math.round(currentBattery * 2.3)} km range
            </span>
          </div>
          <div className="mt-0.5 text-xs text-emerald-100/75">
            {vehicle?.location || 'Bukidnon Corridor'}
          </div>
        </div>
        <StatusBadge status={vehicle?.status || 'available'} className="shrink-0 px-2.5 py-0.5 text-[11px] font-semibold" />
      </div>

      <Progress
        value={currentBattery}
        className="mt-3 h-2 bg-white/15"
        indicatorClassName={currentBattery <= 25 ? 'bg-rose-400' : currentBattery <= 45 ? 'bg-amber-400' : 'bg-emerald-300'}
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
              onClick={() => setShowSim(v => !v)}
              title="Simulate battery level"
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-medium text-emerald-100 transition hover:bg-white/20 cursor-pointer"
            >
              <SlidersHorizontal size={12} /> Level
            </button>
            {activeCharging ? (
              <button
                type="button"
                onClick={() => onStopCharging(activeCharging.id)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-amber-300 cursor-pointer"
              >
                <BatteryCharging size={13} /> Stop Charge
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(vehicle.tripId)}
                onClick={onOpenCharging}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#0f523e] transition hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
              >
                <BatteryCharging size={13} /> Log Charge
              </button>
            )}
          </div>

          {showSim && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-1.5 text-xs">
              <span className="text-emerald-100/80">Battery adjust:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAdjustBattery(vehicle.id, Math.max(5, currentBattery - 5))}
                  className="rounded-lg bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25 cursor-pointer"
                >
                  -5%
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustBattery(vehicle.id, Math.min(100, currentBattery + 5))}
                  className="rounded-lg bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25 cursor-pointer"
                >
                  +5%
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
