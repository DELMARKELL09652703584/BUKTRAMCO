import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Right-hand summary column combining recent operational notifications
 * and a quick-verify payment ledger snapshot.
 */
export default function AlertsAndLedgerCard({
  notifications,
  canViewPayments,
  canReconcilePayments,
  ledger,
  onOpenFinance,
  onReconcile,
}) {
  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#edf3f0] pb-3.5">
          <CardTitle className="flex items-center gap-2"><Bell size={16} className="text-[#184a3a]" /> Notifications &amp; alerts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 pt-4">
          {notifications.slice(0, 4).map(n => (
            <div key={n.id} className="flex gap-3 rounded-xl border border-[#e8f0ec] bg-[#f8fbfa] p-3">
              <div className="mt-0.5 shrink-0">
                {n.type === 'alert' && <AlertTriangle size={15} className="text-amber-600" />}
                {n.type === 'info' && <Info size={15} className="text-sky-600" />}
                {n.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#1b3c35]">{n.text}</p>
                <p className="mt-0.5 text-[10px] text-[#78928a]">{n.time}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {canViewPayments && (
        <Card className="admin-surface-card">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[#edf3f0] pb-3.5">
            <CardTitle>Payment ledger</CardTitle>
            <Button size="sm" variant="ghost" onClick={onOpenFinance} className="text-xs font-bold">Open Finance</Button>
          </CardHeader>
          <CardContent className="divide-y divide-[#edf3f0] pt-1">
            {ledger.slice(0, 4).map(tx => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-[#12332c]">{tx.trip} · {tx.driver}</div>
                  <div className="text-[10.5px] text-[#6d8c83]">{tx.method} · {tx.time}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-extrabold text-[#144736] tabular-nums">{peso(tx.amount)}</span>
                  <StatusBadge status={tx.status} className="px-2 py-0.5 text-[9.5px]" />
                  {canReconcilePayments && tx.status === 'pending-verify' && (
                    <Button size="sm" variant="outline" onClick={() => onReconcile(tx.id)} className="h-6 px-2 text-[10px]">
                      Verify
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
