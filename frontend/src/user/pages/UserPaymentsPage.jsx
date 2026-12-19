import React from 'react';
import { Banknote, CreditCard, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Clean Passenger Payments & Digital Receipts page with QR Ph guide trigger.
 */
export default function UserPaymentsPage({
  passengerPayments,
  totalSettledPhp,
  onOpenQrModal,
}) {
  return (
    <section className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Fares &amp; Digital Receipts</div>
        <h2 className="text-xl font-bold tracking-tight text-[#0b1f3a]">Payments</h2>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#123261] to-[#1d4ed8] p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-blue-200">Total Settled Fares</div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{peso(totalSettledPhp)}</div>
            <div className="mt-0.5 text-xs text-blue-100/85">
              {passengerPayments.length} verified trip transaction{passengerPayments.length === 1 ? '' : 's'}
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpenQrModal}
            className="h-8.5 rounded-xl border border-white/20 bg-white/15 px-3 text-[11px] font-bold text-white hover:bg-white/25"
          >
            <QrCode size={13} /> QR Ph Guide
          </Button>
        </div>
      </div>

      <div className="space-y-2.5">
        {passengerPayments.length ? passengerPayments.map(item => {
          const isQr = String(item.method || '').toLowerCase().includes('qr');
          return (
            <article key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(11,31,58,0.05)]">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  {isQr ? <QrCode size={18} /> : <Banknote size={18} />}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#0b1f3a]">{item.trip} · {item.method}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{item.id} · {item.time}</div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-extrabold text-[#2563eb] tabular-nums">{peso(item.amount)}</div>
                <StatusBadge status={item.status} className="mt-1 px-2 py-0 text-[9px] font-semibold" />
              </div>
            </article>
          );
        }) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
            <CreditCard size={24} className="mx-auto text-slate-400" />
            <div className="mt-2 text-sm font-bold text-[#0b1f3a]">No receipts yet</div>
            <p className="mt-0.5 text-xs text-slate-500">Receipts appear here after your ride is completed.</p>
          </div>
        )}
      </div>
    </section>
  );
}
