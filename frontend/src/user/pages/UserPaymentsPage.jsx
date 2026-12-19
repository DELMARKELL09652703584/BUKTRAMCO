import React from 'react';
import { Banknote, Check, CreditCard, Plus, QrCode, ShieldCheck, Trash2, WalletCards } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import {
  cn,
  DEBIT_CARD_NETWORKS,
  detectCardNetwork,
  MAJOR_CARD_NETWORKS,
  peso,
  USER_PAYMENT_METHODS,
} from '@/lib/utils.js';

const ACCEPTED_CARDS = ['Visa', 'Mastercard', 'JCB', 'American Express', 'UnionPay', 'Discover', 'BancNet'];

/**
 * Clean Passenger Payments, Preferred Method & Saved Cards Manager + Digital Receipts page.
 */
export default function UserPaymentsPage({
  passengerPayments,
  totalSettledPhp,
  preferredPayment = 'Cash',
  setPreferredPayment,
  cardBrand = 'Visa',
  setCardBrand,
  cardLast4 = '',
  setCardLast4,
  savedCards = [],
  onSaveCard,
  onDeleteSavedCard,
  onOpenQrModal,
}) {
  const [addOpen, setAddOpen] = React.useState(false);
  const [newCardType, setNewCardType] = React.useState('Credit Card');
  const [newCardBrand, setNewCardBrand] = React.useState('Visa');
  const [newCardLast4, setNewCardLast4] = React.useState('');
  const [newCardLabel, setNewCardLabel] = React.useState('');
  const [savingCard, setSavingCard] = React.useState(false);

  async function handleSaveCardForm(e) {
    e.preventDefault();
    if (!onSaveCard || newCardLast4.length !== 4) return;
    setSavingCard(true);
    try {
      const saved = await onSaveCard({
        cardType: newCardType,
        cardBrand: newCardBrand,
        cardLast4: newCardLast4,
        label: newCardLabel.trim() || `${newCardBrand} •••• ${newCardLast4}`,
        isDefault: true,
      });
      if (saved) {
        setPreferredPayment?.(saved.cardType);
        setCardBrand?.(saved.cardBrand);
        setCardLast4?.(saved.cardLast4);
        setNewCardLast4('');
        setNewCardLabel('');
        setAddOpen(false);
      }
    } finally {
      setSavingCard(false);
    }
  }

  return (
    <section className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Fares, Cards &amp; Receipts</div>
        <h2 className="text-xl font-bold tracking-tight text-[#0b1f3a]">Payments</h2>
      </div>

      {/* Navy Summary Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#123261] to-[#1d4ed8] p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-blue-200">Total Settled Fares</div>
            <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{peso(totalSettledPhp)}</div>
            <div className="mt-0.5 text-xs text-blue-100/85">
              {passengerPayments.length} verified transaction{passengerPayments.length === 1 ? '' : 's'}
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpenQrModal}
            className="h-8.5 rounded-xl border border-white/20 bg-white/15 px-3 text-[11px] font-bold text-white hover:bg-white/25"
          >
            <QrCode size={13} /> Payment Guide
          </Button>
        </div>
      </div>

      {/* Preferred Checkout Payment & Major Cards */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-[#0b1f3a]">Preferred Checkout Method</div>
            <div className="text-[11px] text-slate-500">Pre-selected when booking a ride</div>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(v => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#2563eb] hover:bg-blue-100 cursor-pointer"
          >
            <Plus size={11} />
            <span>Add Card</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {USER_PAYMENT_METHODS.map(({ id, label }) => {
            const active = preferredPayment === id;
            const Icon = id === 'Cash' ? Banknote : id === 'Debit Card' ? WalletCards : id === 'Credit Card' ? CreditCard : QrCode;
            return (
              <button
                type="button"
                key={id}
                onClick={() => {
                  setPreferredPayment?.(id);
                  if (id === 'Debit Card' && !DEBIT_CARD_NETWORKS.includes(cardBrand)) {
                    setCardBrand?.('Visa');
                  } else if (id === 'Credit Card' && !MAJOR_CARD_NETWORKS.includes(cardBrand)) {
                    setCardBrand?.('Visa');
                  }
                }}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3 py-2.5 font-semibold transition cursor-pointer',
                  active
                    ? 'border-[#2563eb] bg-[#eff6ff] text-[#2563eb] ring-1 ring-[#2563eb]'
                    : 'border-slate-200 bg-slate-50/60 text-[#0b1f3a] hover:bg-slate-100',
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Icon size={14} />
                  <span>{label}</span>
                </span>
                {active && <Check size={13} />}
              </button>
            );
          })}
        </div>

        {/* Add Masked Card Form */}
        {addOpen && (
          <form onSubmit={handleSaveCardForm} className="space-y-2.5 rounded-xl border border-blue-200 bg-slate-50/80 p-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0b1f3a]">Save Debit or Credit Card</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                <ShieldCheck size={11} className="text-[#2563eb]" />
                Stores last 4 digits only
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10.5px] font-semibold text-slate-600">Card Type</Label>
                <Select
                  value={newCardType}
                  onChange={e => setNewCardType(e.target.value)}
                  className="mt-1 h-8.5 w-full bg-white text-xs font-semibold"
                >
                  <option value="Debit Card">Debit Card</option>
                  <option value="Credit Card">Credit Card</option>
                </Select>
              </div>
              <div>
                <Label className="text-[10.5px] font-semibold text-slate-600">Card Network</Label>
                <Select
                  value={newCardBrand}
                  onChange={e => setNewCardBrand(e.target.value)}
                  className="mt-1 h-8.5 w-full bg-white text-xs font-semibold"
                >
                  {ACCEPTED_CARDS.map(b => <option key={b} value={b}>{b}</option>)}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10.5px] font-semibold text-slate-600">Last 4 Digits</Label>
                <Input
                  inputMode="numeric"
                  maxLength={16}
                  required
                  value={newCardLast4}
                  onChange={e => {
                    const digits = e.target.value.replace(/\D/g, '');
                    const detected = detectCardNetwork(digits);
                    if (detected) setNewCardBrand(detected);
                    setNewCardLast4(digits.slice(-4));
                  }}
                  placeholder="e.g. 4242"
                  className="mt-1 h-8.5 bg-white text-xs font-semibold tabular-nums"
                />
              </div>
              <div>
                <Label className="text-[10.5px] font-semibold text-slate-600">Nickname (optional)</Label>
                <Input
                  value={newCardLabel}
                  onChange={e => setNewCardLabel(e.target.value)}
                  placeholder="Personal Visa"
                  className="mt-1 h-8.5 bg-white text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={() => setAddOpen(false)} className="h-7.5 rounded-lg text-[11px]">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingCard || newCardLast4.length !== 4} className="h-7.5 rounded-lg bg-[#2563eb] text-[11px]">
                {savingCard ? 'Saving...' : 'Save Card'}
              </Button>
            </div>
          </form>
        )}

        {/* Saved Cards List */}
        {savedCards.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-600">Your Saved Cards</div>
            {savedCards.map(sc => {
              const selected = preferredPayment === sc.cardType && cardBrand === sc.cardBrand && cardLast4 === sc.cardLast4;
              return (
                <div
                  key={sc.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition',
                    selected ? 'border-[#2563eb] bg-[#eff6ff]/70' : 'border-slate-200/80 bg-slate-50/70',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setPreferredPayment?.(sc.cardType);
                      setCardBrand?.(sc.cardBrand);
                      setCardLast4?.(sc.cardLast4 || '');
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    <CreditCard size={15} className="shrink-0 text-[#2563eb]" />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#0b1f3a]">{sc.label}</div>
                      <div className="text-[10.5px] text-slate-500">{sc.cardType} · {sc.cardBrand}</div>
                    </div>
                  </button>
                  {onDeleteSavedCard && (
                    <button
                      type="button"
                      aria-label={`Remove ${sc.label}`}
                      onClick={() => onDeleteSavedCard(sc.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Accepted Major Networks Strip */}
        <div className="border-t border-slate-100 pt-2.5">
          <div className="text-[10.5px] font-medium text-slate-500">Accepted Debit &amp; Credit Networks:</div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {ACCEPTED_CARDS.map(net => (
              <span
                key={net}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
              >
                {net}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="space-y-2.5">
        <div className="text-xs font-bold text-[#0b1f3a]">Recent Trip Receipts</div>
        {passengerPayments.length ? passengerPayments.map(item => {
          const lowerMethod = String(item.method || '').toLowerCase();
          const isQr = lowerMethod.includes('qr');
          const isCard = lowerMethod.includes('card');
          return (
            <article key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(11,31,58,0.05)]">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  {isQr ? <QrCode size={18} /> : isCard ? <CreditCard size={18} /> : <Banknote size={18} />}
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
