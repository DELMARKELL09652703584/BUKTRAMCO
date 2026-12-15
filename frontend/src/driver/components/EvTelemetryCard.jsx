import React from 'react';
import { BatteryCharging, LocateFixed, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Driver EV battery telemetry, GPS ping, and charging control card.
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
  return (
    <div className="driver-telemetry-card rounded-2xl p-4 text-white shadow-md shadow-emerald-950/15">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[9.5px] font-extrabold tracking-[0.18em] text-emerald-200/90">
            <Zap size={11} className="text-emerald-300" />
            <span>EV TELEMETRY · {vehicle?.id || 'UNIT'}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight tabular-nums">{currentBattery}%</span>
            <span className="text-sm font-semibold text-emerald-100/85 tabular-nums">
              · {vehicle?.rangeKm ?? Math.round(currentBattery * 2.3)} km range
            </span>
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-emerald-50/80">
            {vehicle?.location} · {vehicle?.ltfrbCaseNo}
          </div>
        </div>
        <StatusBadge status={vehicle?.status || 'available'} className="shrink-0 px-2.5 py-0.5 text-[9.5px] font-bold" />
      </div>

      <Progress
        value={currentBattery}
        className="mt-3 h-2 bg-white/15"
        indicatorClassName={currentBattery <= 25 ? 'bg-rose-400' : currentBattery <= 45 ? 'bg-amber-400' : 'bg-emerald-300'}
      />

      {canUpdateVehicle && vehicle && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAdjustBattery(vehicle.id, Math.min(100, currentBattery + 5))}
            className="rounded-xl bg-white/12 px-2.5 py-1.5 text-[10.5px] font-bold transition hover:bg-white/20 cursor-pointer"
          >
            +5%
          </button>
          <button
            type="button"
            onClick={() => onAdjustBattery(vehicle.id, Math.max(5, currentBattery - 5))}
            className="rounded-xl bg-white/12 px-2.5 py-1.5 text-[10.5px] font-bold transition hover:bg-white/20 cursor-pointer"
          >
            -5%
          </button>
          <button
            type="button"
            onClick={onPingGps}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-400/25 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-50 transition hover:bg-emerald-400/35 cursor-pointer"
          >
            <LocateFixed size={12} /> Share GPS
          </button>
          {activeCharging ? (
            <button
              type="button"
              onClick={() => onStopCharging(activeCharging.id)}
              className="ml-auto inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-[10.5px] font-extrabold text-[#12332c] shadow-xs transition hover:bg-amber-300 cursor-pointer"
            >
              <BatteryCharging size={12} /> Stop Charge
            </button>
          ) : (
            <button
              type="button"
              disabled={Boolean(vehicle.tripId)}
              onClick={onOpenCharging}
              className="ml-auto inline-flex items-center gap-1 rounded-xl bg-white/18 px-3 py-1.5 text-[10.5px] font-bold transition hover:bg-white/25 disabled:opacity-40 cursor-pointer"
            >
              <BatteryCharging size={12} /> Charge
            </button>
          )}
        </div>
      )}
    </div>
  );
}
