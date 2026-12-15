import React from 'react';
import { Banknote, BatteryCharging, CheckCircle2, CreditCard, Download, Receipt, RotateCcw, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, downloadCsv, peso } from '@/lib/utils.js';

/**
 * Payment Ledger Verification, Authorized Refunds, Charging Utility Expenses,
 * Driver Remittances, and Gateway Settlement status (Finance Officer authority).
 */
export default function FinancePage({ embedded = false, initialTab = 'ledger' }) {
  const {
    currentUser, adminProfile, ledger, remittances, refunds, chargingExpenses, fleet, governance,
    reconcileTransaction, verifyRemittance, issueRefund, recordChargingExpense, pushToast,
  } = useApp();

  const role = currentUser?.role || adminProfile || 'finance';
  const canReconcile = hasPermission(role, 'payments.reconcile.own');
  const canVerifyRemittance = hasPermission(role, 'remittances.verify.own');
  const canExport = hasPermission(role, 'reports.export.own');

  const [receiptRefs, setReceiptRefs] = React.useState({});
  const [refundTarget, setRefundTarget] = React.useState(null);
  const [refundAmount, setRefundAmount] = React.useState('');
  const [refundReason, setRefundReason] = React.useState('');

  const [expVehicleId, setExpVehicleId] = React.useState(fleet?.[0]?.id || 'EV-01');
  const [expStationName, setExpStationName] = React.useState('Valencia Charging Hub');
  const [expKwh, setExpKwh] = React.useState('');
  const [expAmount, setExpAmount] = React.useState('');
  const [expRef, setExpRef] = React.useState('');
  const [expNotes, setExpNotes] = React.useState('');

  const reconciled = ledger.filter(item => item.status === 'reconciled');
  const pending = ledger.filter(item => item.status === 'pending-verify');
  const reconciledTotal = reconciled.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalRefundsPhp = (refunds || []).reduce((sum, r) => sum + Number(r.amountPhp || 0), 0);
  const totalChargingExpensesPhp = (chargingExpenses || []).reduce((sum, e) => sum + Number(e.amountPhp || 0), 0);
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

  async function handleSubmitRefund(e) {
    e.preventDefault();
    if (!refundTarget) return;
    const saved = await issueRefund(refundTarget.id, {
      amountPhp: Number(refundAmount || 0),
      reason: refundReason,
    });
    if (saved) {
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
    }
  }

  async function handleAddChargingExpense(e) {
    e.preventDefault();
    const saved = await recordChargingExpense({
      vehicleId: expVehicleId,
      stationName: expStationName,
      energyKwh: Number(expKwh || 0),
      amountPhp: Number(expAmount || 0),
      referenceNo: expRef,
      notes: expNotes,
    });
    if (saved) {
      setExpKwh('');
      setExpAmount('');
      setExpRef('');
      setExpNotes('');
    }
  }

  return (
    <div className={cn(embedded ? 'space-y-5' : 'mx-auto max-w-[1480px] space-y-5 px-4 py-6 sm:px-6')}>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-xs">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">FINANCE &amp; COLLECTIONS · BUKTRAMCO</div>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#102924] sm:text-2xl">Payment, Refunds &amp; Remittance Ledger</h2>
          <p className="mt-0.5 text-xs text-[#607f76] sm:text-sm">
            Cash &amp; QR Ph reconciliation, driver shift remittances, authorized refunds, charging expenses, and gateway settlement monitoring.
          </p>
        </div>
        {canExport && (
          <Button variant="outline" size="sm" onClick={exportLedger} className="h-9 rounded-xl font-bold">
            <Download size={14} /> Export ledger CSV
          </Button>
        )}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Wallet} label="Reconciled total" value={peso(reconciledTotal)} note={`${reconciliationRate}% verified`} tone="emerald" />
        <PortalStatCard icon={CreditCard} label="Awaiting QR check" value={String(pending.length)} note="Pending merchant verification" tone="amber" />
        <PortalStatCard icon={Receipt} label="Pending remittances" value={String(pendingRemittances.length)} note="Driver cash turn-ins awaiting FO" tone="sky" />
        <PortalStatCard icon={BatteryCharging} label="Refunds & Charging Out" value={peso(totalRefundsPhp + totalChargingExpensesPhp)} note={`Refunds: ${peso(totalRefundsPhp)} · Energy: ${peso(totalChargingExpensesPhp)}`} tone="rose" />
      </div>

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="ledger"><Wallet size={14} /> Trip Payment Ledger</TabsTrigger>
          <TabsTrigger value="remittances"><CheckCircle2 size={14} /> Driver Remittances ({remittances.length})</TabsTrigger>
          <TabsTrigger value="expenses"><RotateCcw size={14} /> Refunds &amp; Charging Expenses ({(refunds || []).length + (chargingExpenses || []).length})</TabsTrigger>
          <TabsTrigger value="architecture"><CreditCard size={14} /> Gateway Settlements</TabsTrigger>
        </TabsList>

        <TabsContent value="ledger">
          <Card className="admin-surface-card">
            <CardHeader className="border-b border-[#edf3f0] pb-4">
              <CardTitle>Trip payment ledger</CardTitle>
              <CardDescription>Verify QR Ph receipts or authorize trip refunds where documented.</CardDescription>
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
                    {canReconcile && item.status === 'reconciled' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => { setRefundTarget(item); setRefundAmount(String(item.amount)); setRefundReason(''); }}
                        className="h-8 rounded-xl border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                      >
                        <RotateCcw size={12} className="mr-1" /> Refund
                      </Button>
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
              <CardTitle>Driver cash &amp; boundary remittances</CardTitle>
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

        <TabsContent value="expenses" className="space-y-4">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="admin-surface-card">
              <CardHeader className="border-b border-[#edf3f0] pb-4">
                <CardTitle>Authorized Refunds Log</CardTitle>
                <CardDescription>Approved fare adjustments and passenger refunds recorded by Finance</CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-[#edf3f0] p-0">
                {(refunds || []).length ? refunds.map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs">
                    <div>
                      <div className="font-extrabold text-[#12332c]">{r.id} · {r.tripId} ({r.paymentId})</div>
                      <div className="mt-0.5 text-[#5b7b72]">{r.reason}</div>
                      <div className="mt-0.5 text-[10.5px] text-[#78928a]">By {r.refundedBy}</div>
                    </div>
                    <Badge variant="destructive" className="font-extrabold tabular-nums">-{peso(r.amountPhp)}</Badge>
                  </div>
                )) : <p className="p-8 text-center text-xs text-muted-foreground">No refunds issued.</p>}
              </CardContent>
            </Card>

            <Card className="admin-surface-card">
              <CardHeader className="border-b border-[#edf3f0] pb-4">
                <CardTitle>EV Charging Utility Expenses</CardTitle>
                <CardDescription>Track fleet electricity charging receipts and utility payouts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {canReconcile && (
                  <form onSubmit={handleAddChargingExpense} className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 text-xs">
                    <Input value={expVehicleId} onChange={e => setExpVehicleId(e.target.value)} placeholder="Vehicle ID (EV-01)" className="h-8.5 bg-white text-xs font-bold" required />
                    <Input value={expStationName} onChange={e => setExpStationName(e.target.value)} placeholder="Charging Hub" className="h-8.5 bg-white text-xs" required />
                    <Input type="number" step="0.1" min="0" value={expKwh} onChange={e => setExpKwh(e.target.value)} placeholder="Energy (kWh)" className="h-8.5 bg-white text-xs tabular-nums" />
                    <Input type="number" min="0" value={expAmount} onChange={e => setExpAmount(e.target.value)} placeholder="Amount (₱)" className="h-8.5 bg-white text-xs font-bold tabular-nums" required />
                    <Input value={expRef} onChange={e => setExpRef(e.target.value)} placeholder="OR / Receipt Ref" className="h-8.5 bg-white text-xs" />
                    <Input value={expNotes} onChange={e => setExpNotes(e.target.value)} placeholder="Notes" className="h-8.5 bg-white text-xs" />
                    <Button type="submit" size="sm" className="col-span-2 h-8.5 rounded-xl text-xs font-bold">Record Charging Expense</Button>
                  </form>
                )}
                <div className="divide-y divide-[#edf3f0]">
                  {(chargingExpenses || []).map(exp => (
                    <div key={exp.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <div className="font-extrabold text-[#12332c]">{exp.vehicleId} @ {exp.stationName}</div>
                        <div className="text-[10.5px] text-[#6d8c83]">{exp.energyKwh} kWh · Ref: {exp.referenceNo || 'N/A'} · {exp.notes}</div>
                      </div>
                      <span className="font-extrabold text-[#144736] tabular-nums">{peso(exp.amountPhp)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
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
                <div>• Unified trip ledger &amp; Finance Officer reconciliation</div>
              </CardContent>
            </Card>

            <Card className="border-sky-200 bg-[#f5f8ff]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Phase II | Gateway Settlement Monitoring</CardTitle>
                  <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                    {governance.phase2Approved ? 'Enabled' : 'Pending Technical Setup'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs font-medium text-[#2c4b66]">
                <div>• Active Provider: <strong className="uppercase">{governance.phase2Provider || 'none'}</strong></div>
                <div>• Board Approval: <strong>{governance.phase2Approved ? 'Approved' : 'Pending'}</strong></div>
                <div className="rounded-xl border border-sky-200 bg-white p-2.5 text-[11px] text-[#3f5e7a]">
                  Technical gateway credentials &amp; webhooks (`PayMongo` / `Maya`) are managed under <strong>Super Admin → Backup &amp; System</strong>. Finance monitors settled gateway payouts here.
                </div>
              </CardContent>
            </Card>
          </div>
          <Alert className="mt-4 rounded-2xl">
            <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
            <AlertDescription className="text-xs">
              Final fare follows the authorized meter. Super Admin configures payment gateways; Finance Officers reconcile collections, remittances, refunds, and charging utility costs.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(refundTarget)} onOpenChange={open => { if (!open) setRefundTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Authorize Payment Refund · {refundTarget?.id}</DialogTitle>
            <DialogDescription>
              Booking {refundTarget?.trip} · Settled amount {peso(refundTarget?.amount)}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRefund} className="space-y-3">
            <div>
              <Label>Refund Amount (₱)</Label>
              <Input type="number" min="1" max={refundTarget?.amount || 99999} value={refundAmount} onChange={e => setRefundAmount(e.target.value)} required className="mt-1 font-bold tabular-nums" />
            </div>
            <div>
              <Label>Refund Reason / Reference</Label>
              <Input value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="e.g. Overcharge adjustment / Senior discount correction" required className="mt-1" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
              <Button type="submit" className="bg-rose-600 text-white hover:bg-rose-700">Authorize Refund</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
