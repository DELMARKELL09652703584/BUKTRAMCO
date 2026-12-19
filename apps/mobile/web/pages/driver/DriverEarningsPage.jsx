import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Driver Earnings & Shift Remittance tab displaying shift totals,
 * cooperative remittance submission form, and recent remittance statuses.
 */
export default function DriverEarningsPage({
  canReadEarnings,
  shiftTotalPhp,
  completedTodayCount,
  activeDriver,
  cashCollectedToday,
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
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">COLLECTIONS & TURNOVER</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Earnings & Remittance</h2>
      </div>

      {canReadEarnings && (
        <>
          <div className="driver-telemetry-card rounded-2xl p-4 text-white shadow-md shadow-emerald-950/15">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/90">
              Today&apos;s Shift Earnings
            </div>
            <div className="mt-1 text-3xl font-extrabold tabular-nums">{peso(shiftTotalPhp)}</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/12 px-2.5 py-2">
                <div className="text-[9.5px] font-semibold text-emerald-100/80">Trips</div>
                <div className="mt-0.5 text-sm font-extrabold tabular-nums">
                  {completedTodayCount + (activeDriver?.tripsToday || 0)}
                </div>
              </div>
              <div className="rounded-xl bg-white/12 px-2.5 py-2">
                <div className="text-[9.5px] font-semibold text-emerald-100/80">Cash</div>
                <div className="mt-0.5 text-sm font-extrabold tabular-nums">{peso(cashCollectedToday)}</div>
              </div>
              <div className="rounded-xl bg-white/12 px-2.5 py-2">
                <div className="text-[9.5px] font-semibold text-emerald-100/80">QR Ph</div>
                <div className="mt-0.5 text-sm font-extrabold tabular-nums">{peso(qrCollectedToday)}</div>
              </div>
            </div>
          </div>

          <form onSubmit={onSubmitRemittance} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
            <div className="text-xs font-extrabold text-[#12332c]">Submit Cash Remittance</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label className="text-[10.5px] font-bold text-[#527369]">Cash Amount (₱)</Label>
                <Input type="number" min="1" value={remitCash} onChange={e => setRemitCash(e.target.value)} className="mt-1 h-9 text-xs font-bold tabular-nums" />
              </div>
              <div>
                <Label className="text-[10.5px] font-bold text-[#527369]">Deposit Ref</Label>
                <Input value={remitRef} onChange={e => setRemitRef(e.target.value)} className="mt-1 h-9 text-xs font-semibold" />
              </div>
            </div>
            <Input placeholder="Shift handover note (optional)" value={remitNotes} onChange={e => setRemitNotes(e.target.value)} className="h-9 text-xs" />
            <Button type="submit" size="sm" className="h-9.5 w-full rounded-xl text-xs font-extrabold">
              Submit Remittance to Finance
            </Button>
          </form>
        </>
      )}

      <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
        <div className="mb-2.5 text-xs font-extrabold text-[#12332c]">Recent Remittances</div>
        <div className="divide-y divide-[#edf3f0]">
          {remittances.length ? remittances.map(r => (
            <div key={r.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="truncate font-extrabold text-[#12332c]">{r.id} · {r.referenceNo}</div>
                <div className="text-[10.5px] text-[#6d8c83]">{r.shiftDate}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-extrabold text-[#144736] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                <StatusBadge status={r.status} className="mt-0.5 px-2 py-0 text-[8.5px] font-bold" />
              </div>
            </div>
          )) : <p className="text-xs text-muted-foreground">No remittances submitted yet.</p>}
        </div>
      </div>
    </div>
  );
}
