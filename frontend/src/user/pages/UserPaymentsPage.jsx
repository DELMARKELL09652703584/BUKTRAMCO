import React from 'react';
import {
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  QrCode,
  Smartphone,
  Trash2,
  WalletCards,
} from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import PaymentDetailsFields from '@/user/components/PaymentDetailsFields.jsx';
import { cn, DEBIT_CARD_NETWORKS, peso, USER_PAYMENT_METHODS } from '@/lib/utils.js';

const ACCEPTED_CARDS = ['Visa', 'Mastercard', 'JCB', 'American Express', 'UnionPay', 'Discover', 'BancNet', 'GCash'];

const METHOD_ICONS = {
  Cash: Banknote,
  'Debit Card': WalletCards,
  'Credit Card': CreditCard,
  GCash: Smartphone,
  'QR Ph': QrCode,
};

/**
 * Passenger Payments, Preferred Method & Saved Wallets/Cards Manager + Digital Receipts page.
 * Every payment method (Cash, Debit Card, Credit Card, GCash, QR Ph) and every network badge
 * responds interactively on tap.
 */
export default function UserPaymentsPage({
  passengerPayments,
  totalSettledPhp,
  preferredPayment = 'Cash',
  setPreferredPayment,
  cardBrand = 'Visa',
  setCardBrand,
  cardNumber = '',
  setCardNumber,
  cardholderName = '',
  setCardholderName,
  cardExpiry = '',
  setCardExpiry,
  cardCvv = '',
  setCardCvv,
  gcashNumber = '',
  setGcashNumber,
  gcashAccountName = '',
  setGcashAccountName,
  gcashEmail = '',
  setGcashEmail,
  savedCards = [],
  selectedSavedCardId = null,
  onSelectSavedCard,
  onClearSavedCard,
  onSaveMethod,
  savingMethod = false,
  paymentErrors = {},
  clearPaymentError,
  onDeleteSavedCard,
  onOpenQrModal,
  onUseForBooking,
}) {
  function handleNetworkBadgeClick(net) {
    if (net === 'GCash') {
      setPreferredPayment?.('GCash');
      return;
    }
    if (net === 'BancNet') {
      setPreferredPayment?.('Debit Card');
      setCardBrand?.('BancNet');
      return;
    }
    const targetCardType = preferredPayment === 'Debit Card' && DEBIT_CARD_NETWORKS.includes(net)
      ? 'Debit Card'
      : 'Credit Card';
    setPreferredPayment?.(targetCardType);
    setCardBrand?.(net);
  }

  return (
    <section className="space-y-3.5">
      <div>
        <div className="text-[11px] font-medium text-slate-500">Fares, Cards, GCash &amp; Receipts</div>
        <h2 className="font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">Payments</h2>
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

      {/* Preferred Checkout Method + Live Panels for Every Payment Option */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
        <div>
          <div className="text-sm font-bold text-[#0b1f3a]">Preferred Checkout Method</div>
          <div className="text-[11px] text-slate-500">
            Select a payment method to view instructions or enter details
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {USER_PAYMENT_METHODS.map(({ id, label }) => {
            const active = preferredPayment === id;
            const Icon = METHOD_ICONS[id] || CreditCard;
            const spanFull = id === 'QR Ph';
            return (
              <button
                type="button"
                key={id}
                onClick={() => setPreferredPayment?.(id)}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3 py-2.5 font-semibold transition cursor-pointer',
                  spanFull && 'col-span-2',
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

        {/* Debit Card / Credit Card / GCash Interactive Fields */}
        <PaymentDetailsFields
          paymentMethod={preferredPayment}
          cardBrand={cardBrand}
          setCardBrand={setCardBrand}
          cardNumber={cardNumber}
          setCardNumber={setCardNumber}
          cardholderName={cardholderName}
          setCardholderName={setCardholderName}
          cardExpiry={cardExpiry}
          setCardExpiry={setCardExpiry}
          cardCvv={cardCvv}
          setCardCvv={setCardCvv}
          gcashNumber={gcashNumber}
          setGcashNumber={setGcashNumber}
          gcashAccountName={gcashAccountName}
          setGcashAccountName={setGcashAccountName}
          gcashEmail={gcashEmail}
          setGcashEmail={setGcashEmail}
          savedCards={savedCards}
          selectedSavedCardId={selectedSavedCardId}
          onSelectSavedCard={onSelectSavedCard}
          onClearSavedCard={onClearSavedCard}
          onSaveMethod={onSaveMethod}
          savingMethod={savingMethod}
          saveButtonLabel="Save & Use for Checkout"
          errors={paymentErrors}
          clearError={clearPaymentError}
        />

        {/* Interactive QR Ph Panel */}
        {preferredPayment === 'QR Ph' && (
          <div className="space-y-2.5 rounded-2xl border border-blue-200/80 bg-[#eff6ff]/70 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-white text-[#2563eb] shadow-2xs">
                <QrCode size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[#0b1f3a]">QR Ph Universal In-Cab Scan</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Scan the BUKTRAMCO cooperative QR Ph standee inside your EV taxi using BPI, BDO, UnionBank, Maya, GCash, or any PH bank app, then show the confirmation receipt to your driver.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenQrModal}
                className="h-8.5 rounded-xl border-blue-200 bg-white text-[11px] font-semibold text-[#2563eb] hover:bg-blue-50"
              >
                <QrCode size={12} /> View QR Standee
              </Button>
              {onUseForBooking && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onUseForBooking}
                  className="h-8.5 rounded-xl bg-[#2563eb] text-[11px] font-semibold text-white hover:bg-[#1d4ed8]"
                >
                  <span>Book Ride</span>
                  <ArrowRight size={12} />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Cash Panel */}
        {preferredPayment === 'Cash' && (
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3 text-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2563eb] shadow-2xs">
                <Banknote size={17} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[#0b1f3a]">Pay Cash In-Cab</div>
                <div className="text-[10.5px] text-slate-500">
                  Pay your driver upon drop-off via final meter fare.
                </div>
              </div>
            </div>
            {onUseForBooking && (
              <Button
                type="button"
                size="sm"
                onClick={onUseForBooking}
                className="h-8 shrink-0 rounded-xl bg-[#2563eb] px-3 text-[11px] font-semibold text-white hover:bg-[#1d4ed8]"
              >
                Book Ride
              </Button>
            )}
          </div>
        )}

        {/* Saved Payment Methods List */}
        {savedCards.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-600">Saved Cards &amp; GCash</div>
            {savedCards.map(sc => {
              const selected = selectedSavedCardId === sc.id;
              const isGcash = sc.cardType === 'GCash';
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
                    onClick={() => onSelectSavedCard?.(sc)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    {isGcash
                      ? <Smartphone size={15} className="shrink-0 text-[#2563eb]" />
                      : <CreditCard size={15} className="shrink-0 text-[#2563eb]" />}
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[#0b1f3a]">{sc.label}</div>
                      <div className="text-[10.5px] text-slate-500">
                        {sc.cardType} · {sc.cardBrand}
                        {sc.cardExpiry ? ` · Exp ${sc.cardExpiry}` : ''}
                      </div>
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

        {/* Clickable Quick-Select Payment Networks */}
        <div className="border-t border-slate-100 pt-2.5">
          <div className="text-[10.5px] font-medium text-slate-500">
            Quick Select Supported Networks:
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ACCEPTED_CARDS.map(net => {
              const isSelectedNetwork = (preferredPayment === 'GCash' && net === 'GCash')
                || ((preferredPayment === 'Debit Card' || preferredPayment === 'Credit Card') && cardBrand === net);
              return (
                <button
                  type="button"
                  key={net}
                  onClick={() => handleNetworkBadgeClick(net)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold transition cursor-pointer',
                    isSelectedNetwork
                      ? 'border-[#2563eb] bg-[#2563eb] text-white shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-[#eff6ff] hover:text-[#2563eb]',
                  )}
                >
                  {net}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="space-y-2.5">
        <div className="text-xs font-bold text-[#0b1f3a]">Recent Trip Receipts</div>
        {passengerPayments.length ? passengerPayments.map(item => {
          const lowerMethod = String(item.method || '').toLowerCase();
          const isQr = lowerMethod.includes('qr');
          const isGcash = lowerMethod.includes('gcash');
          const isCard = lowerMethod.includes('card');
          return (
            <article key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(11,31,58,0.05)]">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
                  {isQr ? <QrCode size={18} /> : isGcash ? <Smartphone size={18} /> : isCard ? <CreditCard size={18} /> : <Banknote size={18} />}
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
            {onUseForBooking && (
              <Button
                type="button"
                size="sm"
                onClick={onUseForBooking}
                className="mt-4 h-9 gap-1.5 rounded-xl bg-[#2563eb] px-4 text-xs font-bold text-white hover:bg-[#1d4ed8]"
              >
                <span>Book an EV Ride</span>
                <ArrowRight size={13} />
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
