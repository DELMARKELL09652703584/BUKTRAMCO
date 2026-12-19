import React from 'react';
import { ArrowRight, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Financial settlement verification summary card when authorized.
 */
export default function AlertsAndLedgerCard({
  canViewPayments,
  canReconcilePayments,
  ledger = [],
  onOpenFinance,
  onReconcile,
}) {
  if (!canViewPayments) return null;

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-slate-100 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
            <Wallet size={16} className="text-[#2563eb]" /> Recent Payments
          </CardTitle>
          <CardDescription>Quick settlement verification preview</CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={onOpenFinance} className="h-8 gap-1 rounded-xl border-slate-200 text-xs font-semibold text-[#0b1f3a]">
          Open Finance <ArrowRight size={12} />
        </Button>
      </CardHeader>
      <CardContent className="divide-y divide-slate-100 pt-1">
        {ledger.length ? ledger.slice(0, 4).map(tx => (
          <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-[#0b1f3a]">{tx.trip} · {tx.driver}</div>
              <div className="text-[11.5px] text-slate-500">{tx.method} · {tx.time}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[13px] font-bold text-[#0b1f3a] tabular-nums">{peso(tx.amount)}</span>
              <StatusBadge status={tx.status} className="px-2 py-0.5 text-[10px]" />
              {canReconcilePayments && tx.status === 'pending-verify' && (
                <Button size="sm" variant="outline" onClick={() => onReconcile(tx.id)} className="h-7 rounded-lg px-2.5 text-[11px] font-bold">
                  Verify
                </Button>
              )}
            </div>
          </div>
        )) : (
          <div className="py-6 text-center text-xs font-medium text-[#607f76]">No trip payments recorded yet.</div>
        )}
      </CardContent>
    </Card>
  );
}
