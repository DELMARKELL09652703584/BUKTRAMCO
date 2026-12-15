import React from 'react';
import { Banknote, CreditCard, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Passenger Payments & Digital Receipts page with QR Ph guide trigger.
 */
export default function UserPaymentsPage({
  passengerPayments,
  totalSettledPhp,
  onOpenQrModal,
}) {
  return (
    <section className="space-y-3">
      <div>
        <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">FARES & SETTLEMENT</div>
        <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Payments & Receipts</h2>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#195340] via-[#154535] to-[#0f3328] p-4 text-white shadow-md shadow-emerald-950/15">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/85">Total Settled</div>
            <div className="mt-1 text-2xl font-extrabold tabular-nums">{peso(totalSettledPhp)}</div>
            <div className="mt-0.5 text-[11px] text-emerald-100/80">
              {passengerPayments.length} verified trip transaction{passengerPayments.length === 1 ? '' : 's'}
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpenQrModal}
            className="h-8 rounded-xl bg-white/15 px-3 text-[11px] font-bold text-white hover:bg-white/25"
          >
            <QrCode size={13} /> QR Ph Guide
          </Button>
        </div>
      </div>

      <div className="space-y-2.5">
        {passengerPayments.length ? passengerPayments.map(item => {
          const isQr = String(item.method || '').toLowerCase().includes('qr');
          return (
            <article key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff8f4] text-[#184a3a]">
                  {isQr ? <QrCode size={18} /> : <Banknote size={18} />}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-[#12332c]">{item.trip} · {item.method}</div>
                  <div className="mt-0.5 text-[10.5px] text-[#6d8c83]">{item.id} · {item.time}</div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(item.amount)}</div>
                <StatusBadge status={item.status} className="mt-1 px-2 py-0 text-[8.5px] font-bold" />
              </div>
            </article>
          );
        }) : (
          <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-10 text-center">
            <CreditCard size={24} className="mx-auto text-[#8da8a0]" />
            <div className="mt-2 text-sm font-bold text-[#244a42]">No payment receipts yet</div>
            <p className="mt-0.5 text-xs text-[#708e85]">Receipts appear here after your trip is completed.</p>
          </div>
        )}
      </div>
    </section>
  );
}
