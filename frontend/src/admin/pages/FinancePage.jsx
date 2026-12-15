import React from 'react';
import { Banknote, CheckCircle2, Copy, CreditCard, Download, Receipt, ShieldCheck, Wallet, Webhook } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { getApiBaseUrl } from '@/lib/api.js';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, downloadCsv, peso } from '@/lib/utils.js';

/**
 * Payment Ledger Verification, Driver Remittance Review, and Slide 8 Hybrid Payment Architecture page.
 */
export default function FinancePage({ embedded = false, initialTab = 'ledger' }) {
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
    downloadCsv('buktramco-ledger', [
      columns,
      ...ledger.map(item => [
        item.id, item.trip, item.driver, item.meterFare ?? item.amount, item.discount || 0, item.amount, item.method, item.receiptRef || '', item.status,
      ]),
    ]);
    pushToast('Finance ledger exported as CSV.');
  }

  return (
    <div className={cn(embedded ? 'space-y-5' : 'mx-auto max-w-[1480px] space-y-5 px-4 py-6 sm:px-6')}>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-xs">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">FINANCE &amp; OVERSIGHT · BUKTRAMCO</div>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#102924] sm:text-2xl">Payment &amp; remittance reconciliation</h2>
          <p className="mt-0.5 text-xs text-[#607f76] sm:text-sm">
            Phase I cash &amp; QR Ph ledger verification, driver shift remittances, and Phase II gateway readiness.
          </p>
        </div>
        {canExport && (
          <Button variant="outline" size="sm" onClick={exportLedger} className="h-9 rounded-xl font-bold">
            <Download size={14} /> Export ledger CSV
          </Button>
        )}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Wallet} label="Reconciled total" value={peso(reconciledTotal)} note="Verified trip settlements" tone="emerald" />
        <PortalStatCard icon={CreditCard} label="Awaiting QR verification" value={String(pending.length)} note="Merchant receipt check required" tone="amber" />
        <PortalStatCard icon={CheckCircle2} label="Reconciliation rate" value={`${reconciliationRate}%`} note={`${reconciled.length} of ${ledger.length} entries (target: 100%)`} tone="emerald" />
        <PortalStatCard icon={Receipt} label="Pending remittances" value={String(pendingRemittances.length)} note="Driver cash turn-ins awaiting Finance" tone="sky" />
      </div>

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="ledger"><Wallet size={14} /> Trip Payment Ledger</TabsTrigger>
          <TabsTrigger value="remittances"><CheckCircle2 size={14} /> Driver Remittances ({remittances.length})</TabsTrigger>
          <TabsTrigger value="architecture"><CreditCard size={14} /> Hybrid Payment Architecture</TabsTrigger>
        </TabsList>

        <TabsContent value="ledger">
          <Card className="admin-surface-card">
            <CardHeader className="border-b border-[#edf3f0] pb-4">
              <CardTitle>Trip payment ledger</CardTitle>
              <CardDescription>Phase I: Cash and authorized in-cab QR Ph. Finance verifies the actual merchant receipt before reconciling QR Ph.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[#edf3f0] p-0">
              {ledger.map(item => (
                <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#f9fcfb]">
                  <div className="flex min-w-[220px] flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef7f2] text-[#184a3a]">
                      {String(item.method || '').toLowerCase().includes('qr') ? <CreditCard size={18} /> : <Banknote size={18} />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#12332c]">
                        {item.id} · {item.trip} <span className="font-semibold text-[#607f76]">· {item.driver}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-[#6d8c83]">
                        {item.method} · {item.time} {item.receiptRef ? `· Ref: ${item.receiptRef}` : ''}
                      </div>
                      {(item.discount || 0) > 0 && (
                        <div className="mt-0.5 text-[10.5px] font-semibold text-[#5b7b72]">
                          Meter {peso(item.meterFare)} · authorized discount {peso(item.discount)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-right">
                    <div>
                      <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(item.amount)}</div>
                      <StatusBadge status={item.status} className="mt-1 px-2 py-0.5 text-[9.5px]" />
                    </div>
                    {canReconcile && item.status === 'pending-verify' && (
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Receipt ref"
                          value={receiptRefs[item.id] ?? item.receiptRef ?? ''}
                          onChange={e => setReceiptRefs(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="h-8.5 w-36 text-xs"
                        />
                        <Button size="sm" onClick={() => reconcileTransaction(item.id, receiptRefs[item.id])} className="h-8.5 rounded-xl text-xs font-bold">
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
          <Card className="admin-surface-card">
            <CardHeader className="border-b border-[#edf3f0] pb-4">
              <CardTitle>Driver cash &amp; collection remittances</CardTitle>
              <CardDescription>Confirm physical cash deposits and shift collection summaries turned in by drivers.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[#edf3f0] p-0">
              {remittances.length ? remittances.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#f9fcfb]">
                  <div>
                    <div className="text-sm font-extrabold text-[#12332c]">
                      {r.id} · {r.driverName} <span className="font-medium text-[#6d8c83]">({r.shiftDate})</span>
                    </div>
                    <div className="mt-1 text-xs text-[#5d7c73] tabular-nums">
                      Cash: {peso(r.cashCollectedPhp)} · QR Ph: {peso(r.qrCollectedPhp)} · Deposit Ref: <strong className="text-[#12332c]">{r.referenceNo}</strong>
                    </div>
                    {r.notes && <div className="mt-0.5 text-[11px] text-[#78928a]">{r.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="mr-1 text-right">
                      <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                      <StatusBadge status={r.status} className="mt-0.5 px-2 py-0.5 text-[9px]" />
                    </div>
                    {canVerifyRemittance && r.status === 'submitted' && (
                      <>
                        <Button size="sm" onClick={() => verifyRemittance(r.id, 'verified')} className="h-8 rounded-xl text-xs font-bold">Verify</Button>
                        <Button size="sm" variant="outline" onClick={() => verifyRemittance(r.id, 'flagged')} className="h-8 rounded-xl border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50">Flag</Button>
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
            <Card className="border-emerald-200 bg-[#f3fbf7]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Phase I | Direct Settlement (Active)</CardTitle>
                  <Badge variant="success">Active</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs font-medium text-[#2a544a]">
                <div>• Cash and authorized in-cab QR Ph</div>
                <div>• Driver verifies actual merchant receipt before trip completion</div>
                <div>• Unified trip ledger &amp; semi-automated cooperative reconciliation</div>
              </CardContent>
            </Card>

            <Card className="border-sky-200 bg-[#f5f8ff]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Phase II | Optional expansion</CardTitle>
                  <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                    {governance.phase2Approved ? 'Approved' : 'Subject to approval'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs font-medium text-[#2c4b66]">
                <div>• PayMongo or Maya Checkout via signed webhooks (<code className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold">x-webhook-signature</code>)</div>
                <div>• Automated verification and reconciliation once provider fees &amp; settlement terms are validated</div>
                <div className="space-y-1.5 rounded-xl border border-sky-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#1f3d56]">
                    <span className="inline-flex items-center gap-1.5">
                      <Webhook size={13} className="text-sky-600" />
                      Webhook Receiver Endpoint
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const base = getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '');
                        const url = `${base}/api/payments/webhooks/gateway`;
                        navigator.clipboard?.writeText(url);
                        pushToast('Copied gateway webhook URL.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-100 cursor-pointer"
                    >
                      <Copy size={11} /> Copy URL
                    </button>
                  </div>
                  <code className="block break-all rounded-lg bg-[#f4f8ff] px-2.5 py-1.5 text-[10.5px] font-bold text-[#183b5c]">
                    {`${getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '')}/api/payments/webhooks/gateway`}
                  </code>
                </div>
                {canManageGov && (
                  <div className="space-y-2.5 rounded-xl border border-sky-200 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>Gateway provider</Label>
                      <select
                        value={governance.phase2Provider}
                        onChange={e => updateGovernance({ phase2Provider: e.target.value })}
                        className="rounded-lg border border-input bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="none">None (Phase I only)</option>
                        <option value="paymongo">PayMongo (sandbox/pending)</option>
                        <option value="maya">Maya Checkout (sandbox/pending)</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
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
          <Alert className="mt-4 rounded-2xl">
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
