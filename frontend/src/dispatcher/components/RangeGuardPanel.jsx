import React from 'react';
import { Battery, CarFront, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { batteryColor, cn } from '@/lib/utils.js';

function RangeSetting({ label, value, onChange }) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <Input
        type="number"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="mt-1 h-9 bg-white text-sm font-bold text-slate-900 tabular-nums"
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
  bookings = [],
  onPolicyUpdate,
  onAutoMatch,
  onAssignUnit,
  onRequestOverride,
}) {
  const [showSettings, setShowSettings] = React.useState(false);

  return (
    <div className="space-y-5">
      <Card className="portal-surface-card">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-[#0b1f3a]">
              Assign EV Unit {selectedBooking ? <span className="text-[#2563eb]">· {selectedBooking.id}</span> : ''}
            </CardTitle>
            <CardDescription className="mt-1">
              {selectedBooking
                ? <>Minimum range required for this trip: <strong className="text-[#0b1f3a]">{requiredRangeKm} km</strong></>
                : 'Select a booking on the left to evaluate available EV units.'}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowSettings(v => !v)}
              className="h-8.5 rounded-xl border-slate-200 text-xs font-semibold text-[#0b1f3a]"
            >
              <SlidersHorizontal size={13} /> Buffer Settings
            </Button>
            {selectedBooking?.status === 'pending' && (
              <Button size="sm" onClick={() => onAutoMatch(selectedBooking.id)} className="h-8.5 rounded-xl bg-[#2563eb] text-xs font-semibold text-white hover:bg-[#1d4ed8]">
                <Sparkles size={13} /> Auto-Match
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3.5 pt-4">
          {showSettings && (
            <div className="portal-toolbar-well grid gap-2.5 p-3 sm:grid-cols-3">
              <RangeSetting label="Pickup Estimate (km)" value={policyDraft.pickupEstimateKm} onChange={v => onPolicyUpdate('pickupEstimateKm', v)} />
              <RangeSetting label="Charging Access (km)" value={policyDraft.chargingAccessKm} onChange={v => onPolicyUpdate('chargingAccessKm', v)} />
              <RangeSetting label="Safety Reserve (km)" value={policyDraft.reserveKm} onChange={v => onPolicyUpdate('reserveKm', v)} />
            </div>
          )}

          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {units.map(u => {
              const canAssign = ['pending', 'declined', 'timed_out'].includes(selectedBooking?.status) && u.eligible;
              const canFallback = ['pending', 'declined', 'timed_out'].includes(selectedBooking?.status) && !u.eligible && u.status === 'available' && manualDispatchFallback;
              return (
                <div key={u.id} className={cn('flex items-center gap-3 rounded-xl border p-3 transition-colors', u.eligible ? 'border-slate-200 bg-white hover:bg-slate-50/70' : 'border-slate-100 bg-slate-50/70 opacity-80')}>
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', u.eligible ? 'bg-[#eff6ff] text-[#2563eb]' : 'bg-slate-200/70 text-slate-500')}>
                    <CarFront size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0b1f3a]">{u.id}</span>
                      <span className="text-xs font-medium text-slate-600">{u.model} · {u.driver}</span>
                      {u.eligible && (
                        <span className="rounded-md bg-[#eff6ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#1d4ed8]">
                          +{u.rangeKm - requiredRangeKm} km buffer
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0b1f3a] tabular-nums">
                        <Battery size={12} /> {u.battery}% · {u.rangeKm} km
                      </span>
                      <Progress
                        value={u.battery}
                        className="h-1.5 w-16"
                        indicatorClassName={batteryColor(u.battery)}
                      />
                      <span className="truncate">{u.location}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {u.eligible ? (
                      <Button size="sm" disabled={!canAssign} onClick={() => onAssignUnit(u.id)} className="h-8.5 rounded-xl bg-[#2563eb] text-xs font-semibold text-white hover:bg-[#1d4ed8]">
                        {!['pending', 'declined', 'timed_out'].includes(selectedBooking?.status) ? 'Confirmed' : 'Assign'}
                      </Button>
                    ) : canFallback ? (
                      <Button size="sm" variant="outline" onClick={() => onRequestOverride(u)} className="h-8.5 rounded-xl border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-50">
                        Override
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700">
                        <X size={12} /> {u.reason.includes('Range') ? 'Low range' : u.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <CorridorFleetMap
        fleet={fleet}
        chargingStations={chargingStations}
        bookings={bookings}
        title="Live Fleet Map"
        description="Real-time EV units & charging hubs across Valencia and Malaybalay"
        rightTag="Sayre Hwy"
      />
    </div>
  );
}
