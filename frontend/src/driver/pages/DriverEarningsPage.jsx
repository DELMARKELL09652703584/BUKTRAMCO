import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Clean Driver Earnings & Shift Remittance tab displaying shift totals,
 * cooperative remittance submission form, and recent remittance statuses.
 */
export default function DriverEarningsPage({
  canReadEarnings,
  shiftTotalPhp,
  completedTodayCount,
  activeDriver,
  cashCollectedToday,
  cardCollectedToday = 0,
  qrCollectedToday,
  remitCash,
  setRemitCash,
  remitRef,
  setRemitRef,
  remitNotes,
  setRemitNotes,
  onSubmitRemittance,
  remittances,
}) {
  return (
    <div className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Collections &amp; Turnover</div>
        <h2 className="text-xl font-bold tracking-tight text-[#0b1f3a]">Earnings &amp; Remittance</h2>
      </div>

      {canReadEarnings && (
        <>
          <div className="driver-telemetry-card rounded-2xl p-4 text-white shadow-sm">
            <div className="text-[11px] font-semibold text-blue-200">
              Today&apos;s Shift Earnings
            </div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{peso(shiftTotalPhp)}</div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              <div className="rounded-xl bg-white/12 px-2 py-2">
                <div className="text-[10px] font-medium text-blue-100/80">Trips</div>
                <div className="mt-0.5 text-xs font-bold tabular-nums">
                  {completedTodayCount + (activeDriver?.tripsToday || 0)}
                </div>
              </div>
              <div className="rounded-xl bg-white/12 px-2 py-2">
                <div className="text-[10px] font-medium text-blue-100/80">Cash</div>
                <div className="mt-0.5 text-xs font-bold tabular-nums">{peso(cashCollectedToday)}</div>
              </div>
              <div className="rounded-xl bg-white/12 px-2 py-2">
                <div className="text-[10px] font-medium text-blue-100/80">Cards</div>
                <div className="mt-0.5 text-xs font-bold tabular-nums">{peso(cardCollectedToday)}</div>
              </div>
              <div className="rounded-xl bg-white/12 px-2 py-2">
                <div className="text-[10px] font-medium text-blue-100/80">QR Ph</div>
                <div className="mt-0.5 text-xs font-bold tabular-nums">{peso(qrCollectedToday)}</div>
              </div>
            </div>
          </div>

          <form onSubmit={onSubmitRemittance} className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
            <div className="text-sm font-bold text-[#0b1f3a]">Submit Cash Remittance</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label className="text-[11px] font-semibold text-slate-600">Cash Amount (₱)</Label>
                <Input type="number" min="1" value={remitCash} onChange={e => setRemitCash(e.target.value)} className="mt-1 h-9.5 text-xs font-bold tabular-nums" />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-slate-600">Deposit Ref</Label>
                <Input value={remitRef} onChange={e => setRemitRef(e.target.value)} className="mt-1 h-9.5 text-xs font-semibold" />
              </div>
            </div>
            <Input placeholder="Shift handover note (optional)" value={remitNotes} onChange={e => setRemitNotes(e.target.value)} className="h-9.5 text-xs" />
            <Button type="submit" size="sm" className="h-10 w-full rounded-xl bg-[#2563eb] text-xs font-bold hover:bg-[#1d4ed8]">
              Submit Remittance to Finance
            </Button>
          </form>
        </>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
        <div className="mb-2.5 text-sm font-bold text-[#0b1f3a]">Recent Remittances</div>
        <div className="divide-y divide-slate-100">
          {remittances.length ? remittances.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="truncate font-bold text-[#0b1f3a]">{r.id} · {r.referenceNo}</div>
                <div className="text-[10.5px] text-slate-500">{r.shiftDate}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-extrabold text-[#2563eb] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                <StatusBadge status={r.status} className="mt-0.5 px-2 py-0 text-[9px] font-semibold" />
              </div>
            </div>
          )) : <p className="text-xs text-slate-500">No remittances submitted yet.</p>}
        </div>
      </div>
    </div>
  );
}
