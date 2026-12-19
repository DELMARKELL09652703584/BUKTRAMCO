import React from 'react';
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, Info, Wallet } from 'lucide-react';
import { AdminEmptyState } from '@/admin/components/AdminPrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Right-hand summary column combining recent operational notifications
 * and a quick-verify payment ledger snapshot.
 */
export default function AlertsAndLedgerCard({
  notifications = [],
  canViewPayments,
  canReconcilePayments,
  ledger = [],
  onOpenFinance,
  onReconcile,
}) {
  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
            <Bell size={16} className="text-[#2563eb]" /> Notifications &amp; Alerts
          </CardTitle>
          <CardDescription>Live operational updates from fleet, dispatch, and SOS triggers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 pt-4">
          {notifications.length ? notifications.slice(0, 4).map(n => (
            <div key={n.id} className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="mt-0.5 shrink-0">
                {n.type === 'alert' && <AlertTriangle size={15} className="text-amber-600" />}
                {n.type === 'info' && <Info size={15} className="text-[#2563eb]" />}
                {n.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600" />}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold leading-snug text-[#0b1f3a]">{n.text}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">{n.time}</p>
              </div>
            </div>
          )) : (
            <AdminEmptyState
              icon={Bell}
              title="No active alerts"
              description="System and dispatch notifications will appear here."
            />
          )}
        </CardContent>
      </Card>

      {canViewPayments && (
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
      )}
    </div>
  );
}
