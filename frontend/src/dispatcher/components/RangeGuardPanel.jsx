import React from 'react';
import { AlertTriangle, Battery, CarFront, Sparkles, X } from 'lucide-react';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { cn } from '@/lib/utils.js';

function RangeSetting({ label, value, onChange }) {
  return (
    <label className="block text-[10.5px] font-bold text-[#527369]">
      {label}
      <Input
        type="number"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="mt-1 h-9 text-sm font-extrabold text-[#144736] tabular-nums"
      />
    </label>
  );
}

/**
 * EV Range Guard evaluator, manual/fallback unit assignment list,
 * and live Sayre Highway fleet map.
 */
export default function RangeGuardPanel({
  selectedBooking,
  policyDraft,
  requiredRangeKm,
  units,
  manualDispatchFallback,
  fleet,
  chargingStations,
  onPolicyUpdate,
  onAutoMatch,
  onAssignUnit,
  onRequestOverride,
}) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-4">
          <div>
            <CardTitle>
              Assign EV unit {selectedBooking ? <span className="text-[#1f7a5c]">· {selectedBooking.id}</span> : ''}
            </CardTitle>
            <CardDescription className="mt-1">
              {selectedBooking ? (
                <>
                  Range Guard: Pickup ({policyDraft.pickupEstimateKm} km) + Trip ({selectedBooking.distanceKm} km) + Hub ({policyDraft.chargingAccessKm} km) + Reserve ({policyDraft.reserveKm} km) ={' '}
                  <strong className="text-[#144736]">{requiredRangeKm} km required</strong>
                </>
              ) : 'Select a booking to evaluate eligible EVs.'}
            </CardDescription>
          </div>
          {selectedBooking?.status === 'pending' && (
            <Button size="sm" variant="secondary" onClick={() => onAutoMatch(selectedBooking.id)} className="rounded-xl font-bold">
              <Sparkles size={13} /> Auto-Match Best EV
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="grid gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 sm:grid-cols-3">
            <RangeSetting label="Pickup estimate (km)" value={policyDraft.pickupEstimateKm} onChange={v => onPolicyUpdate('pickupEstimateKm', v)} />
            <RangeSetting label="Charging access (km)" value={policyDraft.chargingAccessKm} onChange={v => onPolicyUpdate('chargingAccessKm', v)} />
            <RangeSetting label="Safety reserve (km)" value={policyDraft.reserveKm} onChange={v => onPolicyUpdate('reserveKm', v)} />
          </div>

          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {units.map(u => {
              const canAssign = ['pending', 'declined'].includes(selectedBooking?.status) && u.eligible;
              const canFallback = ['pending', 'declined'].includes(selectedBooking?.status) && !u.eligible && u.status === 'available' && manualDispatchFallback;
              return (
                <div key={u.id} className={cn('flex items-center gap-3 rounded-xl border p-3 transition-colors', u.eligible ? 'border-[#d6e8e1] bg-white hover:bg-[#f9fcfb]' : 'border-[#eceeee] bg-[#fafafa] opacity-85')}>
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', u.eligible ? 'bg-[#e7f5ee] text-[#184a3a]' : 'bg-slate-100 text-slate-500')}>
                    <CarFront size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#12332c]">{u.id}</span>
                      <span className="text-xs font-semibold text-[#607f76]">{u.model} · {u.driver}</span>
                      {u.eligible && (
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-700">
                          +{u.rangeKm - requiredRangeKm} km margin
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5 text-[11px] font-medium text-[#607f76]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#144736] tabular-nums">
                        <Battery size={12} /> {u.battery}% · {u.rangeKm} km
                      </span>
                      <Progress
                        value={u.battery}
                        className="h-1.5 w-16"
                        indicatorClassName={u.battery <= 25 ? 'bg-rose-500' : u.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                      />
                      <span className="truncate">{u.location}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {u.eligible ? (
                      <Button size="sm" disabled={!canAssign} onClick={() => onAssignUnit(u.id)} className="rounded-xl text-xs font-bold">
                        {!['pending', 'declined'].includes(selectedBooking?.status) ? 'Confirmed' : 'Assign EV'}
                      </Button>
                    ) : canFallback ? (
                      <Button size="sm" variant="outline" onClick={() => onRequestOverride(u)} className="rounded-xl border-amber-300 text-xs font-bold text-amber-800 hover:bg-amber-50">
                        Fallback assign
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200/70">
                        <X size={12} /> {u.reason.includes('Range') ? 'Range blocked' : u.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] font-medium text-[#6d8c83]">
            <AlertTriangle size={12} className="mr-1 -mt-0.5 inline text-amber-600" />
            Decision support only; it does not replace the vehicle&apos;s onboard battery management or safety systems.
          </p>
        </CardContent>
      </Card>

      <CorridorFleetMap
        fleet={fleet}
        chargingStations={chargingStations}
        title="Live fleet & charging hubs (Sayre Hwy corridor)"
        description="Real-time EV units & charging stations"
        rightTag="Valencia · Malaybalay · Maramag"
      />
    </div>
  );
}
