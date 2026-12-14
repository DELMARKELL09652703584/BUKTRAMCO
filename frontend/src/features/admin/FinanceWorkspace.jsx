import React from 'react';
import { CheckCircle2, CreditCard, Download, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { csvEscape, peso } from '@/lib/utils.js';

export default function FinanceWorkspace() {
  const {
    currentUser, adminProfile, ledger, remittances, governance,
    reconcileTransaction, verifyRemittance, updateGovernance, pushToast,
  } = useApp();

  const role = currentUser?.role || adminProfile || 'finance';
  const canReconcile = hasPermission(role, 'payments.reconcile.own');
  const canVerifyRemittance = hasPermission(role, 'remittances.verify.own');
  const canExport = hasPermission(role, 'reports.export.own');
  const canManageGov = hasPermission(role, 'governance.manage.own');

  const [receiptRefs, setReceiptRefs] = React.useState({});

  const reconciled = ledger.filter(item => item.status === 'reconciled');
  const pending = ledger.filter(item => item.status === 'pending-verify');
  const reconciledTotal = reconciled.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const reconciliationRate = ledger.length ? Math.round((reconciled.length / ledger.length) * 100) : 100;
  const pendingRemittances = remittances.filter(r => r.status === 'submitted');

  function exportLedger() {
    const columns = ['transaction_id', 'trip_id', 'driver', 'meter_fare_php', 'authorized_discount_php', 'amount_php', 'method', 'receipt_ref', 'status'];
    const rows = [
      columns,
      ...ledger.map(item => [
        item.id, item.trip, item.driver, item.meterFare ?? item.amount, item.discount || 0, item.amount, item.method, item.receiptRef || '', item.status,
      ]),
    ];
    const csv = rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `buktramco-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('Finance ledger exported as CSV.');
  }

  return (
    <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.2em] text-[#7e9892]">FINANCE & OVERSIGHT · BUKTRAMCO</div>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#163a35]">Payment & remittance reconciliation</h2>
          <p className="mt-1 text-sm text-[#6a8580]">
            Phase I cash & QR Ph ledger verification, driver shift remittances, and Phase II gateway readiness (Slide 8).
          </p>
        </div>
        {canExport && (
          <Button variant="outline" onClick={exportLedger}>
            <Download size={15} /> Export ledger CSV
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FinanceMetric label="Reconciled total" value={peso(reconciledTotal)} note="Verified trip settlements" />
        <FinanceMetric label="Awaiting QR verification" value={String(pending.length)} note="Merchant receipt check required" />
        <FinanceMetric label="Reconciliation rate" value={`${reconciliationRate}%`} note={`${reconciled.length} of ${ledger.length} entries (Slide 12 target: 100%)`} />
        <FinanceMetric label="Pending remittances" value={String(pendingRemittances.length)} note="Driver cash turn-ins awaiting Finance" />
      </div>

      <Tabs defaultValue="ledger" className="mt-5">
        <TabsList>
          <TabsTrigger value="ledger"><Wallet size={14} /> Trip Payment Ledger</TabsTrigger>
          <TabsTrigger value="remittances"><CheckCircle2 size={14} /> Driver Remittances ({remittances.length})</TabsTrigger>
          <TabsTrigger value="architecture"><CreditCard size={14} /> Hybrid Payment Architecture (Slide 8)</TabsTrigger>
        </TabsList>

        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <CardTitle>Trip payment ledger</CardTitle>
              <CardDescription>Phase I: Cash and authorized in-cab QR Ph. Finance verifies the actual merchant receipt before reconciling QR Ph.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[#edf1ee] p-0">
              {ledger.map(item => (
                <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-[220px] flex-1">
                    <div className="text-sm font-semibold text-[#264a43]">
                      {item.id} · {item.trip} <span className="font-normal text-[#6d8782]">· {item.driver}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#7f9792]">
                      {item.method} · {item.time} {item.receiptRef ? `· Ref: ${item.receiptRef}` : ''}
                    </div>
                    {(item.discount || 0) > 0 && (
                      <div className="mt-1 text-[10px] text-[#68837d]">
                        Meter {peso(item.meterFare)} · authorized discount {peso(item.discount)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-right">
                    <div>
                      <div className="text-sm font-bold text-[#1f4a40]">{peso(item.amount)}</div>
                      <StatusBadge status={item.status} className="mt-1 px-2 py-0.5 text-[10px]" />
                    </div>
                    {canReconcile && item.status === 'pending-verify' && (
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Receipt ref"
                          value={receiptRefs[item.id] ?? item.receiptRef ?? ''}
                          onChange={e => setReceiptRefs(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="h-8 w-36 text-xs"
                        />
                        <Button size="sm" onClick={() => reconcileTransaction(item.id, receiptRefs[item.id])}>
                          Verify receipt
                        </Button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="remittances">
          <Card>
            <CardHeader>
              <CardTitle>Driver cash & collection remittances</CardTitle>
              <CardDescription>Confirm physical cash deposits and shift collection summaries turned in by drivers.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[#edf1ee] p-0">
              {remittances.length ? remittances.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <div className="text-sm font-bold text-[#183a35]">
                      {r.id} · {r.driverName} <span className="font-normal text-[#6f8a84]">({r.shiftDate})</span>
                    </div>
                    <div className="mt-1 text-xs text-[#6f8a84]">
                      Cash: {peso(r.cashCollectedPhp)} · QR Ph: {peso(r.qrCollectedPhp)} · Deposit Ref: <strong>{r.referenceNo}</strong>
                    </div>
                    {r.notes && <div className="mt-0.5 text-[11px] text-[#82968e]">{r.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="mr-2 text-right">
                      <div className="text-sm font-extrabold text-[#184a3a]">{peso(r.remittedAmountPhp)}</div>
                      <StatusBadge status={r.status} className="mt-0.5 px-2 py-0.5 text-[9px]" />
                    </div>
                    {canVerifyRemittance && r.status === 'submitted' && (
                      <>
                        <Button size="sm" onClick={() => verifyRemittance(r.id, 'verified')}>Verify</Button>
                        <Button size="sm" variant="outline" onClick={() => verifyRemittance(r.id, 'flagged')} className="text-rose-700">Flag</Button>
                      </>
                    )}
                  </div>
                </div>
              )) : <p className="p-8 text-center text-sm text-muted-foreground">No driver remittances submitted yet.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="architecture">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-emerald-200 bg-[#f1faf5]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Phase I | Initial pilot (Active)</CardTitle>
                  <Badge variant="success">Active</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[#355a53]">
                <div>• Cash and authorized in-cab QR Ph</div>
                <div>• Driver verifies actual merchant receipt before trip completion</div>
                <div>• Unified trip ledger & semi-automated cooperative reconciliation</div>
              </CardContent>
            </Card>

            <Card className="border-blue-200 bg-[#f4f7ff]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Phase II | Optional expansion</CardTitle>
                  <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                    {governance.phase2Approved ? 'Approved' : 'Subject to approval'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-[#355a53]">
                <div>• PayMongo or Maya Checkout via signed webhooks (`POST /api/payments/webhooks/gateway`)</div>
                <div>• Automated verification and reconciliation once provider fees & settlement terms are validated</div>
                {canManageGov && (
                  <div className="space-y-2 rounded-xl border border-blue-200 bg-white p-3">
                    <div className="flex items-center justify-between">
                      <Label>Gateway provider</Label>
                      <select
                        value={governance.phase2Provider}
                        onChange={e => updateGovernance({ phase2Provider: e.target.value })}
                        className="rounded-lg border border-input bg-white px-2 py-1 text-xs"
                      >
                        <option value="none">None (Phase I only)</option>
                        <option value="paymongo">PayMongo (sandbox/pending)</option>
                        <option value="maya">Maya Checkout (sandbox/pending)</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Board approval for Phase II gateway</Label>
                      <Switch
                        checked={Boolean(governance.phase2Approved)}
                        onCheckedChange={checked => updateGovernance({ phase2Approved: checked })}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          <Alert className="mt-4">
            <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
            <AlertDescription className="text-xs">
              Final fare follows the authorized meter. Provider fees and settlement terms must be validated before activating Phase II checkout.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function FinanceMetric({ label, value, note }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-xs font-medium text-[#6f8a84]">{label}</div>
        <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#184a3a]">{value}</div>
        <p className="mt-2 text-[11px] text-[#81958b]">{note}</p>
      </CardContent>
    </Card>
  );
}
