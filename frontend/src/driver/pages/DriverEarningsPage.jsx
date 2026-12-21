import React from 'react';
import { Banknote, Receipt } from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Clean Driver Earnings & Shift Remittance tab displaying shift totals,
 * cooperative remittance submission form, and recent remittance statuses
 * in a responsive desktop/mobile grid.
 */
export default function DriverEarningsPage({
  canReadEarnings,
  shiftTotalPhp,
  completedTodayCount,
  saving,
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
    <section className="ev-wide">
      <div className="ev-title">
        <h1>Earnings &amp; remittance</h1>
        <p>Track verified shift collections and submit cash turnover to Finance.</p>
      </div>

      <div className="ev-grid">
        {canReadEarnings && (
          <div className="ev-stack">
            <div className="driver-telemetry-card rounded-2xl p-5 text-white shadow-sm">
              <div className="text-xs font-semibold text-blue-200">
                Verified collections today
              </div>
              <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{peso(shiftTotalPhp)}</div>
              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/12 px-3 py-2">
                  <div className="text-[11px] font-medium text-blue-100/80">Trips</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">{completedTodayCount}</div>
                </div>
                <div className="rounded-xl bg-white/12 px-3 py-2">
                  <div className="text-[11px] font-medium text-blue-100/80">Cash</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">{peso(cashCollectedToday)}</div>
                </div>
                <div className="rounded-xl bg-white/12 px-3 py-2">
                  <div className="text-[11px] font-medium text-blue-100/80">Cards</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">{peso(cardCollectedToday)}</div>
                </div>
                <div className="rounded-xl bg-white/12 px-3 py-2">
                  <div className="text-[11px] font-medium text-blue-100/80">QR / GCash</div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">{peso(qrCollectedToday)}</div>
                </div>
              </div>
            </div>

            <form onSubmit={onSubmitRemittance} className="ev-panel ev-stack">
              <div className="flex items-center gap-2.5">
                <span className="ev-badge"><Banknote /></span>
                <div>
                  <h2 style={{ marginBottom: 0 }}>Submit Cash Remittance</h2>
                  <p className="ev-hint">Record cash handover for Finance verification</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="ev-field" htmlFor="remit-amount">
                  Cash Amount (₱)
                  <input
                    required
                    id="remit-amount"
                    type="number"
                    min="1"
                    max="500000"
                    value={remitCash}
                    onChange={e => setRemitCash(e.target.value)}
                    placeholder="e.g. 340"
                    className="font-bold tabular-nums"
                  />
                </label>
                <label className="ev-field" htmlFor="remit-ref">
                  Deposit Ref
                  <input
                    required
                    id="remit-ref"
                    maxLength={64}
                    value={remitRef}
                    onChange={e => setRemitRef(e.target.value)}
                    placeholder="e.g. COOP-SHIFT-01"
                  />
                </label>
              </div>
              <label className="ev-field" htmlFor="remit-notes">
                Handover Note (optional)
                <input
                  id="remit-notes"
                  maxLength={200}
                  placeholder="Shift handover note (optional)"
                  value={remitNotes}
                  onChange={e => setRemitNotes(e.target.value)}
                />
              </label>
              <button disabled={saving} type="submit" className="ev-primary w-full">
                {saving ? 'Submitting…' : 'Submit Remittance to Finance'}
              </button>
            </form>
          </div>
        )}

        <div className="ev-panel ev-stack">
          <div className="ev-row">
            <h2 style={{ marginBottom: 0 }}>Recent remittances</h2>
            <span className="rounded-full bg-[#f3f7f5] px-2.5 py-0.5 text-xs font-semibold text-[#506c66] tabular-nums">
              {remittances.length} total
            </span>
          </div>
          <div>
            {remittances.length ? remittances.map(r => (
              <div key={r.id} className="ev-item">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#103e37]">{r.id} · {r.referenceNo}</div>
                  <small>{r.shiftDate}{r.notes ? ` · ${r.notes}` : ''}</small>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-extrabold text-[#087359] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                  <StatusBadge status={r.status} className="mt-0.5 px-2 py-0 text-[10px] font-semibold" />
                </div>
              </div>
            )) : (
              <div className="rounded-xl border border-dashed border-[#dbe7e3] bg-[#f3f7f5] px-4 py-8 text-center">
                <Receipt size={22} className="mx-auto text-[#506c66]" />
                <div className="mt-2 text-xs font-bold text-[#103e37]">No remittances yet</div>
                <p className="mt-0.5 text-xs">Submitted shift remittances appear here for Finance review.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
