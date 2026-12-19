import React from 'react';
import { Banknote, BatteryCharging, CheckCircle2, CreditCard, Download, Receipt, RotateCcw, ShieldCheck, Users, Wallet } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, downloadCsv, peso } from '@/lib/utils.js';

/**
 * Payment Ledger Verification, Driver Boundary & Outstanding Cash Balances,
 * Authorized Refunds, Charging Utility Expenses, and Gateway Settlement status.
 */
export default function FinancePage({ embedded = false, initialTab = 'ledger' }) {
  const {
    currentUser, adminProfile, ledger, remittances, refunds, chargingExpenses, fleet, governance, integrations,
    reconcileTransaction, verifyRemittance, issueRefund, recordChargingExpense, pushToast,
  } = useApp();

  const role = getEffectiveRole(currentUser, adminProfile);
  const canReconcile = hasPermission(role, 'payments.reconcile.own');
  const canVerifyRemittance = hasPermission(role, 'remittances.verify.own');
  const canExport = hasPermission(role, 'reports.export.own');

  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [ledgerQuery, setLedgerQuery] = React.useState('');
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

  const driverBalances = React.useMemo(() => {
    const map = new Map();
    const ensure = name => {
      const key = String(name || 'Driver').trim();
      if (!map.has(key)) {
        map.set(key, {
          driverName: key,
          cashLedgerPhp: 0,
          cardLedgerPhp: 0,
          qrLedgerPhp: 0,
          declaredCashPhp: 0,
          verifiedRemittedPhp: 0,
          pendingRemittedPhp: 0,
        });
      }
      return map.get(key);
    };

    for (const tx of ledger || []) {
      const entry = ensure(tx.driver);
      const lower = String(tx.method || '').toLowerCase();
      if (lower.includes('qr') || lower.includes('gcash')) entry.qrLedgerPhp += Number(tx.amount || 0);
      else if (lower.includes('card')) entry.cardLedgerPhp += Number(tx.amount || 0);
      else entry.cashLedgerPhp += Number(tx.amount || 0);
    }

    for (const rem of remittances || []) {
      const entry = ensure(rem.driverName);
      entry.declaredCashPhp += Number(rem.cashCollectedPhp || 0);
      if (rem.status === 'verified') entry.verifiedRemittedPhp += Number(rem.remittedAmountPhp || 0);
      else if (rem.status === 'submitted') entry.pendingRemittedPhp += Number(rem.remittedAmountPhp || 0);
    }

    return Array.from(map.values()).map(d => {
      const cashResponsibility = Math.max(d.cashLedgerPhp, d.declaredCashPhp);
      const outstandingPhp = Math.max(0, cashResponsibility - d.verifiedRemittedPhp);
      return { ...d, cashResponsibility, outstandingPhp };
    });
  }, [ledger, remittances]);

  const totalOutstandingPhp = driverBalances.reduce((sum, d) => sum + d.outstandingPhp, 0);

  const filteredLedger = ledger.filter(item =>
    `${item.id} ${item.trip} ${item.driver} ${item.method} ${item.receiptRef || ''}`
      .toLowerCase()
      .includes(ledgerQuery.trim().toLowerCase()),
  );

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
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-xs">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#64748b]">Finance &amp; Collections · BUKTRAMCO</div>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#0b1f3a] sm:text-2xl">Payment, Refunds &amp; Remittance Ledger</h2>
            <p className="mt-0.5 text-[13px] text-[#64748b]">
              Verify Cash, Debit/Credit Card &amp; QR Ph receipts, track outstanding driver balances, approve remittances, issue refunds, and log EV charging bills.
            </p>
          </div>
          {canExport && (
            <Button variant="outline" size="sm" onClick={exportLedger} className="h-9.5 rounded-xl font-bold">
              <Download size={14} /> Export Ledger CSV
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard
          icon={Wallet}
          label="Reconciled Fares"
          value={peso(reconciledTotal)}
          note={`${reconciliationRate}% receipts verified`}
          tone="emerald"
          onClick={() => setActiveTab('ledger')}
          actionLabel="Ledger"
        />
        <PortalStatCard
          icon={CreditCard}
          label="Awaiting Slip Check"
          value={String(pending.length)}
          note="Cards & QR Ph verification"
          tone="amber"
          onClick={() => setActiveTab('ledger')}
          actionLabel="Review"
        />
        <PortalStatCard
          icon={Receipt}
          label="Outstanding Cash Balance"
          value={peso(totalOutstandingPhp)}
          note={`${pendingRemittances.length} pending turn-in(s)`}
          tone={totalOutstandingPhp > 0 ? 'sky' : 'emerald'}
          onClick={() => setActiveTab('remittances')}
          actionLabel="Verify"
        />
        <PortalStatCard
          icon={BatteryCharging}
          label="Refunds & Charging Out"
          value={peso(totalRefundsPhp + totalChargingExpensesPhp)}
          note={`Refunds: ${peso(totalRefundsPhp)} · Energy: ${peso(totalChargingExpensesPhp)}`}
          tone="rose"
          onClick={() => setActiveTab('expenses')}
          actionLabel="View"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="flex-wrap">
            <TabsTrigger value="ledger"><Wallet size={14} /> Trip Payment Ledger</TabsTrigger>
            <TabsTrigger value="remittances"><CheckCircle2 size={14} /> Remittances &amp; Balances ({remittances.length})</TabsTrigger>
            <TabsTrigger value="expenses"><RotateCcw size={14} /> Refunds &amp; Charging ({(refunds || []).length + (chargingExpenses || []).length})</TabsTrigger>
            <TabsTrigger value="architecture"><CreditCard size={14} /> Gateway Status</TabsTrigger>
          </TabsList>

          {embedded && canExport && (
            <Button variant="outline" size="sm" onClick={exportLedger} className="h-9 rounded-xl border-[#e2e8f0] font-bold text-[#2563eb]">
              <Download size={14} /> Export Ledger CSV
            </Button>
          )}
        </div>

        <TabsContent value="ledger">
          <Card className="admin-surface-card">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#f1f5f9] pb-4">
              <div>
                <CardTitle>Trip Payment Ledger ({filteredLedger.length})</CardTitle>
                <CardDescription>Verify Card / QR Ph receipts or authorize documented fare refunds.</CardDescription>
              </div>
              <AdminSearchInput value={ledgerQuery} onChange={setLedgerQuery} placeholder="Search trip, driver, or receipt..." />
            </CardHeader>
            <CardContent className="p-0">
              {filteredLedger.length ? (
                <div className="divide-y divide-[#f1f5f9]">
                  {filteredLedger.map(item => (
                    <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#f8fafc]">
                      <div className="flex min-w-[240px] flex-1 items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                          {String(item.method || '').toLowerCase().includes('qr') || String(item.method || '').toLowerCase().includes('card') || String(item.method || '').toLowerCase().includes('gcash')
                            ? <CreditCard size={18} />
                            : <Banknote size={18} />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold text-[#0b1f3a]">
                            {item.id} · {item.trip} <span className="font-semibold text-[#64748b]">· {item.driver}</span>
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-[#64748b]">
                            {item.method} · {item.time} {item.receiptRef ? `· Ref: ${item.receiptRef}` : ''}
                          </div>
                          {(item.discount || 0) > 0 && (
                            <div className="mt-0.5 text-[11px] font-semibold text-[#64748b]">
                              Meter {peso(item.meterFare)} · authorized discount {peso(item.discount)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-right">
                        <div>
                          <div className="text-[15px] font-extrabold text-[#2563eb] tabular-nums">{peso(item.amount)}</div>
                          <StatusBadge status={item.status} className="mt-1 px-2 py-0.5 text-[10px]" />
                        </div>
                        {canReconcile && item.status === 'pending-verify' && (
                          <div className="flex items-center gap-2">
                            <Input
                              placeholder="Receipt ref"
                              value={receiptRefs[item.id] ?? item.receiptRef ?? ''}
                              onChange={e => setReceiptRefs(prev => ({ ...prev, [item.id]: e.target.value }))}
                              className="h-9 w-36 text-xs"
                            />
                            <Button size="sm" onClick={() => reconcileTransaction(item.id, receiptRefs[item.id])} className="h-9 rounded-xl text-xs font-bold">
                              Verify Receipt
                            </Button>
                          </div>
                        )}
                        {canReconcile && item.status === 'reconciled' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => { setRefundTarget(item); setRefundAmount(String(item.amount)); setRefundReason(''); }}
                            className="h-8.5 rounded-xl border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                          >
                            <RotateCcw size={12} className="mr-1" /> Issue Refund
                          </Button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="p-6">
                  <AdminEmptyState
                    icon={Wallet}
                    title="No ledger entries match"
                    description="Clear your search box or wait for completed trip settlements."
                    actionLabel={ledgerQuery ? 'Clear search' : undefined}
                    onAction={ledgerQuery ? () => setLedgerQuery('') : undefined}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="remittances" className="space-y-5">
          {driverBalances.length > 0 && (
            <Card className="admin-surface-card">
              <CardHeader className="border-b border-[#f1f5f9] pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Users size={17} className="text-[#2563eb]" /> Driver Boundary &amp; Outstanding Balances
                </CardTitle>
                <CardDescription>Tracks collected cash vs verified turn-ins to highlight unverified or remaining driver cash balances.</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Driver</TableHead>
                      <TableHead>Cash Collections</TableHead>
                      <TableHead>Cards, GCash &amp; QR Ph</TableHead>
                      <TableHead>Verified Remitted</TableHead>
                      <TableHead>Pending Check</TableHead>
                      <TableHead className="text-right">Outstanding Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {driverBalances.map(d => (
                      <TableRow key={d.driverName}>
                        <TableCell className="font-bold text-[#0b1f3a]">{d.driverName}</TableCell>
                        <TableCell className="font-semibold tabular-nums">{peso(d.cashResponsibility)}</TableCell>
                        <TableCell className="text-xs font-semibold text-[#64748b] tabular-nums">{peso(d.qrLedgerPhp + d.cardLedgerPhp)}</TableCell>
                        <TableCell className="font-bold text-emerald-700 tabular-nums">{peso(d.verifiedRemittedPhp)}</TableCell>
                        <TableCell className="font-semibold text-amber-700 tabular-nums">{peso(d.pendingRemittedPhp)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={d.outstandingPhp > 0 ? 'warning' : 'success'} className="font-extrabold tabular-nums">
                            {d.outstandingPhp > 0 ? peso(d.outstandingPhp) : 'Settled (₱0)'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          <Card className="admin-surface-card">
            <CardHeader className="border-b border-[#f1f5f9] pb-4">
              <CardTitle>Driver Cash &amp; Shift Remittances</CardTitle>
              <CardDescription>Verify physical cash deposits and shift collection summaries turned in by drivers.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {remittances.length ? (
                <div className="divide-y divide-[#f1f5f9]">
                  {remittances.map(r => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#f8fafc]">
                      <div>
                        <div className="text-[13.5px] font-bold text-[#0b1f3a]">
                          {r.id} · {r.driverName} <span className="font-medium text-[#64748b]">({r.shiftDate})</span>
                        </div>
                        <div className="mt-1 text-xs text-[#64748b] tabular-nums">
                          Cash: {peso(r.cashCollectedPhp)} · QR Ph: {peso(r.qrCollectedPhp)} · Deposit Ref: <strong className="text-[#0b1f3a]">{r.referenceNo}</strong>
                        </div>
                        {r.notes && <div className="mt-0.5 text-[11.5px] text-[#64748b]">{r.notes}</div>}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="mr-1 text-right">
                          <div className="text-[15px] font-extrabold text-[#2563eb] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                          <StatusBadge status={r.status} className="mt-0.5 px-2 py-0.5 text-[10px]" />
                        </div>
                        {canVerifyRemittance && r.status === 'submitted' && (
                          <>
                            <Button size="sm" onClick={() => verifyRemittance(r.id, 'verified')} className="h-8.5 rounded-xl text-xs font-bold">Approve</Button>
                            <Button size="sm" variant="outline" onClick={() => verifyRemittance(r.id, 'flagged')} className="h-8.5 rounded-xl border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50">Flag</Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6">
                  <AdminEmptyState icon={Receipt} title="No remittances submitted" description="Driver shift cash turn-ins will appear here for Finance verification." />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="space-y-4">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="admin-surface-card">
              <CardHeader className="border-b border-[#f1f5f9] pb-4">
                <CardTitle>Authorized Refunds Log</CardTitle>
                <CardDescription>Approved fare adjustments and passenger refunds recorded by Finance</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {(refunds || []).length ? (
                  <div className="divide-y divide-[#f1f5f9]">
                    {refunds.map(r => (
                      <div key={r.id} className="flex items-center justify-between gap-3 px-6 py-4 text-xs">
                        <div>
                          <div className="text-[13px] font-bold text-[#0b1f3a]">{r.id} · {r.tripId} ({r.paymentId})</div>
                          <div className="mt-0.5 text-[#64748b]">{r.reason}</div>
                          <div className="mt-0.5 text-[11px] text-[#64748b]">Authorized by {r.refundedBy}</div>
                        </div>
                        <Badge variant="destructive" className="font-extrabold tabular-nums">-{peso(r.amountPhp)}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6">
                    <AdminEmptyState icon={RotateCcw} title="No refunds issued" description="Use Issue Refund in the Trip Payment Ledger tab if a fare adjustment is needed." />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="admin-surface-card">
              <CardHeader className="border-b border-[#f1f5f9] pb-4">
                <CardTitle>EV Charging Utility Expenses</CardTitle>
                <CardDescription>Record fleet electricity charging receipts and depot utility bills</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {canReconcile && (
                  <form onSubmit={handleAddChargingExpense} className="admin-toolbar-well grid grid-cols-2 gap-3 p-3.5 text-xs">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">EV Unit ID</Label>
                      <Input value={expVehicleId} onChange={e => setExpVehicleId(e.target.value)} placeholder="EV-01" className="h-9 bg-white text-xs font-bold" required />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">Charging Hub</Label>
                      <Input value={expStationName} onChange={e => setExpStationName(e.target.value)} placeholder="Valencia Charging Hub" className="h-9 bg-white text-xs" required />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">Energy (kWh)</Label>
                      <Input type="number" step="0.1" min="0" value={expKwh} onChange={e => setExpKwh(e.target.value)} placeholder="0.0" className="h-9 bg-white text-xs tabular-nums" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">Amount (₱)</Label>
                      <Input type="number" min="0" value={expAmount} onChange={e => setExpAmount(e.target.value)} placeholder="0" className="h-9 bg-white text-xs font-bold tabular-nums" required />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">OR / Receipt Ref</Label>
                      <Input value={expRef} onChange={e => setExpRef(e.target.value)} placeholder="Optional ref no." className="h-9 bg-white text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-[#475569]">Notes</Label>
                      <Input value={expNotes} onChange={e => setExpNotes(e.target.value)} placeholder="Shift top-up details" className="h-9 bg-white text-xs" />
                    </div>
                    <Button type="submit" size="sm" className="col-span-2 h-9.5 rounded-xl text-xs font-bold">Record Charging Expense</Button>
                  </form>
                )}

                {(chargingExpenses || []).length ? (
                  <div className="divide-y divide-[#f1f5f9]">
                    {chargingExpenses.map(exp => (
                      <div key={exp.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                        <div>
                          <div className="text-[13px] font-bold text-[#0b1f3a]">{exp.vehicleId} @ {exp.stationName}</div>
                          <div className="mt-0.5 text-[11.5px] text-[#64748b]">{exp.energyKwh} kWh · Ref: {exp.referenceNo || 'N/A'} {exp.notes ? `· ${exp.notes}` : ''}</div>
                        </div>
                        <span className="text-[13.5px] font-extrabold text-[#2563eb] tabular-nums">{peso(exp.amountPhp)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <AdminEmptyState icon={BatteryCharging} title="No charging expenses logged" description="Log EV hub electricity receipts using the form above." />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="architecture">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-emerald-200 bg-[#f8fafc]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Phase I | Direct Settlement (Active)</CardTitle>
                  <Badge variant="success">Active</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-[13px] font-medium text-[#475569]">
                <div>• Cash, major Debit/Credit Cards (Visa, Mastercard, JCB, Amex, UnionPay, BancNet), and QR Ph</div>
                <div>• Driver verifies terminal / merchant receipt before trip completion</div>
                <div>• Unified ledger &amp; Finance Officer cash turn-in verification</div>
              </CardContent>
            </Card>

            <Card className="border-sky-200 bg-[#f5f8ff]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Phase II | Automated Gateway Settlements</CardTitle>
                  <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                    {governance.phase2Approved ? 'Enabled' : 'Pending Technical Setup'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-[13px] font-medium text-[#2c4b66]">
                <div>• Active Provider: <strong className="uppercase">{governance.phase2Provider || 'none'}</strong></div>
                <div>• Board Approval: <strong>{governance.phase2Approved ? 'Approved' : 'Pending'}</strong></div>
                <div>
                  • Webhook Secrets:{' '}
                  <strong>
                    PayMongo ({integrations?.paymongoWebhookConfigured ? 'Ready' : 'Not Set'}) · Maya ({integrations?.mayaWebhookConfigured ? 'Ready' : 'Not Set'})
                  </strong>
                </div>
                <div className="rounded-xl border border-sky-200 bg-white p-3 text-xs text-[#3f5e7a]">
                  Gateway API webhooks (PayMongo / Maya) are configured under <strong>System &amp; Backups</strong>. Finance Officers audit all settled payouts here.
                </div>
              </CardContent>
            </Card>
          </div>
          <Alert className="mt-4 rounded-2xl border-[#e2e8f0] bg-white">
            <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
            <AlertDescription className="text-xs text-[#475569]">
              Final fare follows the authorized meter. Super Admins configure gateway integrations; Finance Officers reconcile trip payments, remittances, refunds, and charging bills.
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
