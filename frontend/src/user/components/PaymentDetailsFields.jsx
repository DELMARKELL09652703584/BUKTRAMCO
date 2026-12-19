import React from 'react';
import {
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import {
  cn,
  DEBIT_CARD_NETWORKS,
  detectCardNetwork,
  formatCardExpiryInput,
  formatCardNumberInput,
  formatPhMobileInput,
  isCardPaymentMethod,
  isValidLuhn,
  MAJOR_CARD_NETWORKS,
} from '@/lib/utils.js';

/**
 * Reusable, properly formatted and validated checkout details form for:
 * - Debit Card / Credit Card (Card Number, Cardholder Name, Expiry MM/YY, CVV, Network)
 * - GCash (Registered Mobile Number, Account Name, Optional Receipt Email)
 *
 * Security: Full card PAN and CVV stay strictly in local component state for
 * format/Luhn validation and are never transmitted or persisted to the backend.
 */
export default function PaymentDetailsFields({
  paymentMethod,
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
  saveButtonLabel = 'Save for faster checkout',
  errors = {},
  clearError,
}) {
  const [showCvv, setShowCvv] = React.useState(false);

  const isCard = isCardPaymentMethod(paymentMethod);
  const isGcash = paymentMethod === 'GCash';
  if (!isCard && !isGcash) return null;

  const cardNetworks = paymentMethod === 'Debit Card' ? DEBIT_CARD_NETWORKS : MAJOR_CARD_NETWORKS;
  const matchingSaved = savedCards.filter(c =>
    isGcash ? c.cardType === 'GCash' : isCardPaymentMethod(c.cardType),
  );
  const activeSaved = matchingSaved.find(c => c.id === selectedSavedCardId) || null;
  const rawCardDigits = String(cardNumber || '').replace(/\D/g, '');
  const cvvLimit = cardBrand === 'American Express' ? 4 : 3;
  const cardDigitsValid = rawCardDigits.length >= 13 && isValidLuhn(rawCardDigits);
  const rawGcashDigits = String(gcashNumber || '').replace(/\D/g, '');
  const gcashNumberValid = /^(09\d{9}|639\d{9})$/.test(rawGcashDigits);

  function handleCardNumberChange(e) {
    const formatted = formatCardNumberInput(e.target.value, cardBrand);
    const digits = formatted.replace(/\D/g, '');
    const detected = detectCardNetwork(digits);
    if (detected && setCardBrand) {
      setCardBrand(detected);
    }
    onClearSavedCard?.();
    setCardNumber?.(formatted);
    clearError?.('cardNumber');
  }

  function handleExpiryChange(e) {
    const next = formatCardExpiryInput(e.target.value, cardExpiry);
    setCardExpiry?.(next);
    clearError?.('cardExpiry');
  }

  function handleCvvChange(e) {
    const clean = e.target.value.replace(/\D/g, '').slice(0, cvvLimit);
    setCardCvv?.(clean);
    clearError?.('cardCvv');
  }

  function handleGcashMobileChange(e) {
    const formatted = formatPhMobileInput(e.target.value);
    onClearSavedCard?.();
    setGcashNumber?.(formatted);
    clearError?.('gcashNumber');
  }

  return (
    <div className="space-y-3 rounded-2xl border border-blue-200/80 bg-slate-50/85 p-3.5 text-xs">
      {/* Saved Method Quick Chips */}
      {matchingSaved.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600">
              {isGcash ? 'Saved GCash Accounts' : 'Saved Cards'}
            </span>
            {activeSaved && (
              <button
                type="button"
                onClick={() => onClearSavedCard?.(true)}
                className="text-[10.5px] font-semibold text-[#2563eb] hover:underline cursor-pointer"
              >
                + Use new {isGcash ? 'number' : 'card'}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {matchingSaved.map(item => {
              const selected = item.id === activeSaved?.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => onSelectSavedCard?.(item)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                    selected
                      ? 'border-[#2563eb] bg-[#2563eb] text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-[#0b1f3a] hover:border-slate-300',
                  )}
                >
                  {isGcash ? <Smartphone size={11} /> : <CreditCard size={11} />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCard && (
        <>
          {/* Card Network Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#0b1f3a]">
                {paymentMethod} Network
              </span>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500">
                <ShieldCheck size={11} className="text-[#2563eb]" />
                Encrypted
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cardNetworks.map(brand => {
                const activeBrand = cardBrand === brand;
                return (
                  <button
                    type="button"
                    key={brand}
                    onClick={() => {
                      setCardBrand?.(brand);
                      clearError?.('cardNumber');
                    }}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                      activeBrand
                        ? 'border-[#2563eb] bg-[#2563eb] text-white shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                    )}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          </div>

          {activeSaved ? (
            <div className="space-y-2.5 rounded-xl border border-blue-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#0b1f3a]">{activeSaved.label}</div>
                  <div className="text-[10.5px] text-slate-500">
                    {activeSaved.cardType} · {activeSaved.cardBrand} ·••• {activeSaved.cardLast4}
                    {activeSaved.cardholderName ? ` · ${activeSaved.cardholderName}` : ''}
                  </div>
                </div>
                <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-bold text-[#2563eb]">
                  Selected
                </span>
              </div>

              <div>
                <Label htmlFor={`saved-cvv-${paymentMethod}`} className="text-[11px] font-semibold text-slate-600">
                  Security Code (CVV / CVC) to confirm
                </Label>
                <div className="relative mt-1">
                  <Lock size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id={`saved-cvv-${paymentMethod}`}
                    type={showCvv ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={cvvLimit}
                    value={cardCvv}
                    onChange={handleCvvChange}
                    placeholder={cvvLimit === 4 ? '1234' : '123'}
                    className="h-9.5 bg-white pl-8 pr-9 text-xs font-bold tracking-widest tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={showCvv ? 'Hide CVV' : 'Show CVV'}
                    onClick={() => setShowCvv(v => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1f3a] cursor-pointer"
                  >
                    {showCvv ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {errors.cardCvv && <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.cardCvv}</p>}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Cardholder Name */}
              <div>
                <Label htmlFor={`card-holder-${paymentMethod}`} className="text-[11px] font-semibold text-slate-700">
                  Cardholder Name *
                </Label>
                <div className="relative mt-1">
                  <User size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id={`card-holder-${paymentMethod}`}
                    type="text"
                    autoComplete="cc-name"
                    value={cardholderName}
                    onChange={e => {
                      setCardholderName?.(e.target.value);
                      clearError?.('cardholderName');
                    }}
                    placeholder="e.g. JUAN DELA CRUZ"
                    className="h-9.5 bg-white pl-8 text-xs font-semibold uppercase placeholder:normal-case"
                  />
                </div>
                {errors.cardholderName && (
                  <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.cardholderName}</p>
                )}
              </div>

              {/* Full Card Number */}
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor={`card-number-${paymentMethod}`} className="text-[11px] font-semibold text-slate-700">
                    Card Number *
                  </Label>
                  {cardDigitsValid && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700">
                      <CheckCircle2 size={11} /> {cardBrand} verified
                    </span>
                  )}
                </div>
                <div className="relative mt-1">
                  <CreditCard size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#2563eb]" />
                  <Input
                    id={`card-number-${paymentMethod}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    maxLength={23}
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="0000 0000 0000 0000"
                    className="h-9.5 bg-white pl-8 pr-16 text-xs font-bold tracking-wider tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0b1f3a]">
                    {cardBrand}
                  </span>
                </div>
                {errors.cardNumber && (
                  <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.cardNumber}</p>
                )}
              </div>

              {/* Expiration Date + CVV */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label htmlFor={`card-exp-${paymentMethod}`} className="text-[11px] font-semibold text-slate-700">
                    Expiration (MM/YY) *
                  </Label>
                  <Input
                    id={`card-exp-${paymentMethod}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={handleExpiryChange}
                    placeholder="MM/YY"
                    className="mt-1 h-9.5 bg-white text-xs font-bold tracking-wider tabular-nums"
                  />
                  {errors.cardExpiry && (
                    <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.cardExpiry}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor={`card-cvv-${paymentMethod}`} className="text-[11px] font-semibold text-slate-700">
                    CVV / CVC *
                  </Label>
                  <div className="relative mt-1">
                    <Input
                      id={`card-cvv-${paymentMethod}`}
                      type={showCvv ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      maxLength={cvvLimit}
                      value={cardCvv}
                      onChange={handleCvvChange}
                      placeholder={cvvLimit === 4 ? '1234' : '123'}
                      className="h-9.5 bg-white pr-8 text-xs font-bold tracking-widest tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label={showCvv ? 'Hide CVV' : 'Show CVV'}
                      onClick={() => setShowCvv(v => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1f3a] cursor-pointer"
                    >
                      {showCvv ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  {errors.cardCvv && (
                    <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.cardCvv}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {onSaveMethod && !activeSaved && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={savingMethod}
              onClick={onSaveMethod}
              className="h-8.5 w-full rounded-xl border-blue-200 bg-white text-[11px] font-semibold text-[#2563eb] hover:bg-[#eff6ff]"
            >
              {savingMethod ? 'Saving...' : saveButtonLabel}
            </Button>
          )}
        </>
      )}

      {isGcash && (
        <>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0b1f3a]">
              <Smartphone size={13} className="text-[#2563eb]" />
              GCash Wallet Details
            </span>
            {gcashNumberValid && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700">
                <CheckCircle2 size={11} /> Valid PH number
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            <div>
              <Label htmlFor="gcash-mobile" className="text-[11px] font-semibold text-slate-700">
                Registered GCash Mobile Number *
              </Label>
              <div className="relative mt-1">
                <Phone size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#2563eb]" />
                <Input
                  id="gcash-mobile"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={16}
                  value={gcashNumber}
                  onChange={handleGcashMobileChange}
                  placeholder="0917 123 4567"
                  className="h-9.5 bg-white pl-8 text-xs font-bold tracking-wide tabular-nums"
                />
              </div>
              {errors.gcashNumber && (
                <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.gcashNumber}</p>
              )}
            </div>

            <div>
              <Label htmlFor="gcash-account-name" className="text-[11px] font-semibold text-slate-700">
                Registered GCash Account Name *
              </Label>
              <div className="relative mt-1">
                <User size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  id="gcash-account-name"
                  type="text"
                  autoComplete="name"
                  value={gcashAccountName}
                  onChange={e => {
                    onClearSavedCard?.();
                    setGcashAccountName?.(e.target.value);
                    clearError?.('gcashAccountName');
                  }}
                  placeholder="e.g. Alex Santos"
                  className="h-9.5 bg-white pl-8 text-xs font-semibold"
                />
              </div>
              {errors.gcashAccountName && (
                <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.gcashAccountName}</p>
              )}
            </div>

            <div>
              <Label htmlFor="gcash-email" className="text-[11px] font-semibold text-slate-700">
                Receipt Email (optional)
              </Label>
              <div className="relative mt-1">
                <Mail size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  id="gcash-email"
                  type="email"
                  autoComplete="email"
                  value={gcashEmail}
                  onChange={e => {
                    setGcashEmail?.(e.target.value);
                    clearError?.('gcashEmail');
                  }}
                  placeholder="name@example.ph"
                  className="h-9.5 bg-white pl-8 text-xs"
                />
              </div>
              {errors.gcashEmail && (
                <p className="mt-1 text-[10.5px] font-semibold text-rose-600">{errors.gcashEmail}</p>
              )}
            </div>
          </div>

          {onSaveMethod && !activeSaved && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={savingMethod}
              onClick={onSaveMethod}
              className="h-8.5 w-full rounded-xl border-blue-200 bg-white text-[11px] font-semibold text-[#2563eb] hover:bg-[#eff6ff]"
            >
              {savingMethod ? 'Saving...' : 'Save GCash account'}
            </Button>
          )}
        </>
      )}
      {/* Cryptographic Security Assurance Strip */}
      <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2 text-[10.5px] font-medium text-slate-600">
        <Lock size={11} className="shrink-0 text-[#2563eb]" />
        <span>TLS encrypted · AES-256 protected · Raw card numbers &amp; CVVs are never stored</span>
      </div>
    </div>
  );
}
