import React from 'react';
import { Banknote, CreditCard, MessageSquare, Phone, QrCode, Smartphone, WalletCards } from 'lucide-react';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, formatPaymentDisplay, isCardPaymentMethod, peso, statusLabel, USER_PAYMENT_METHODS } from '@/lib/utils.js';

const DRIVER_TRIP_STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver-en-route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in-progress', label: 'In Trip' },
  { key: 'completed', label: 'Settle' },
];

/**
 * Active ride execution panel for drivers featuring stage progression,
 * masked passenger relay controls, live corridor map, and meter settlement.
 */
export default function ActiveTripPanel({
  activeRide,
  vehicle,
  pickupPin,
  dropoffPin,
  fareInput,
  setFareInput,
  discountReason,
  onDiscountReasonChange,
  discountInput,
  setDiscountInput,
  paymentMethod,
  setPaymentMethod,
  qrReceiptRef,
  setQrReceiptRef,
  qrVerified,
  setQrVerified,
  netSettlementPhp,
  onAdvanceStage,
  onCompleteTrip,
  onNotifyPassenger,
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_16px_-4px_rgba(11,31,58,0.06)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold text-slate-500">
            Active Trip · {activeRide.id}
          </div>
          <h3 className="mt-0.5 text-[15px] font-bold text-[#0b1f3a]">
            {statusLabel(activeRide.status)}
          </h3>
        </div>
        <StatusBadge status={activeRide.status} className="shrink-0 px-2.5 py-0.5 text-[10.5px] font-semibold" />
      </div>

      <TripStepper steps={DRIVER_TRIP_STEPS} currentKey={activeRide.status} />

      <CorridorMap
        interactive={false}
        pickupPin={pickupPin}
        dropoffPin={dropoffPin}
        assignedUnit={vehicle}
        distanceKm={activeRide.distanceKm}
        overlayBanner={
          activeRide.status === 'driver-en-route'
            ? `Pick up ${activeRide.passenger}`
            : statusLabel(activeRide.status)
        }
        heightClass="h-[165px]"
      />

      {/* Combined Passenger & Route Card */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-200/70 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <InitialsAvatar name={activeRide.passenger} color="#2563eb" size="sm" />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#0b1f3a]">{activeRide.passenger}</div>
              <div className="truncate text-[11px] text-slate-500">
                {activeRide.passengerPhoneMasked || 'Verified Passenger'} · {formatPaymentDisplay(activeRide.payment, activeRide.cardBrand, activeRide.cardLast4, activeRide.gcashPhoneMasked)}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Call passenger"
              onClick={() => onNotifyPassenger('Calling passenger via masked relay.')}
              className="h-8.5 w-8.5 rounded-full bg-white"
            >
              <Phone size={14} />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Message passenger"
              onClick={() => onNotifyPassenger('Arrival message sent to passenger.')}
              className="h-8.5 w-8.5 rounded-full bg-white"
            >
              <MessageSquare size={14} />
            </Button>
          </div>
        </div>

        <RouteTimeline pickup={activeRide.pickup} dropoff={activeRide.dropoff} compact className="bg-transparent p-0" />
      </div>

      {/* Next Stage / Meter Settlement Controls */}
      <div>
        {activeRide.status === 'confirmed' && (
          <Button
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'driver-en-route')}
          >
            Start En Route to Pickup
          </Button>
        )}
        {activeRide.status === 'driver-en-route' && (
          <Button
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'arrived')}
          >
            Mark Arrived at Pickup
          </Button>
        )}
        {activeRide.status === 'arrived' && (
          <Button
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'in-progress')}
          >
            Start Trip (Passenger On Board)
          </Button>
        )}
        {activeRide.status === 'in-progress' && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/75 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0b1f3a]">
                Settle Meter Fare
              </span>
              <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-bold text-[#2563eb] tabular-nums">
                Net {peso(netSettlementPhp)}
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <Label className="text-[11px] font-semibold text-slate-600">Final Fare (Authorized Meter ₱)</Label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={fareInput}
                  onChange={e => setFareInput(e.target.value)}
                  className="mt-1 h-9.5 bg-white text-sm font-bold tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">Discount Type</Label>
                  <Select
                    value={discountReason}
                    onChange={e => onDiscountReasonChange(e.target.value)}
                    className="mt-1 h-9 w-full bg-white text-xs font-semibold text-[#0b1f3a]"
                  >
                    <option value="None">None</option>
                    <option value="Senior Citizen (20%)">Senior Citizen (20%)</option>
                    <option value="PWD (20%)">PWD (20%)</option>
                    <option value="Student (20%)">Student (20%)</option>
                    <option value="Authorized promo">Custom authorized</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">Discount (₱)</Label>
                  <Input
                    type="number"
                    min="0"
                    max={Number(fareInput) || 0}
                    value={discountInput}
                    onChange={e => setDiscountInput(e.target.value)}
                    className="mt-1 h-9 bg-white font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {USER_PAYMENT_METHODS.map(({ id, label }) => {
                const Icon = id === 'Cash'
                  ? Banknote
                  : id === 'Debit Card'
                    ? WalletCards
                    : id === 'Credit Card'
                      ? CreditCard
                      : id === 'GCash'
                        ? Smartphone
                        : QrCode;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setPaymentMethod(id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer',
                      id === 'QR Ph' && 'col-span-2',
                      paymentMethod === id
                        ? 'border-[#2563eb] bg-[#eff6ff] text-[#2563eb] ring-1 ring-[#2563eb]'
                        : 'border-slate-200 bg-white text-slate-600',
                    )}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'QR Ph' && (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs">
                <div>
                  <Label className="text-[11px] font-semibold text-amber-900">QR Ph Merchant Receipt Ref</Label>
                  <Input value={qrReceiptRef} onChange={e => setQrReceiptRef(e.target.value)} className="mt-1 h-8.5 bg-white text-xs font-semibold" />
                </div>
                <label className="flex items-start gap-2 text-[11px] font-semibold text-amber-900 cursor-pointer">
                  <input type="checkbox" checked={qrVerified} onChange={e => setQrVerified(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[#2563eb]" />
                  <span>I verified the actual QR Ph merchant receipt.</span>
                </label>
              </div>
            )}

            {paymentMethod === 'GCash' && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-[#eff6ff]/80 p-3 text-xs">
                <div>
                  <Label className="text-[11px] font-semibold text-[#0b1f3a]">GCash Reference Number</Label>
                  <Input
                    value={qrReceiptRef}
                    onChange={e => setQrReceiptRef(e.target.value)}
                    placeholder={`e.g. GCASH-${activeRide.id}`}
                    className="mt-1 h-8.5 bg-white text-xs font-semibold"
                  />
                </div>
                <label className="flex items-start gap-2 text-[11px] font-semibold text-[#0b1f3a] cursor-pointer">
                  <input type="checkbox" checked={qrVerified} onChange={e => setQrVerified(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[#2563eb]" />
                  <span>GCash payment confirmed ({formatPaymentDisplay('GCash', 'GCash', activeRide.cardLast4, activeRide.gcashPhoneMasked)}).</span>
                </label>
              </div>
            )}

            {isCardPaymentMethod(paymentMethod) && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-[#eff6ff]/80 p-3 text-xs">
                <div>
                  <Label className="text-[11px] font-semibold text-[#0b1f3a]">
                    {paymentMethod} Terminal Approval / Receipt Ref
                  </Label>
                  <Input
                    value={qrReceiptRef}
                    onChange={e => setQrReceiptRef(e.target.value)}
                    placeholder={`e.g. POS-${activeRide.id}`}
                    className="mt-1 h-8.5 bg-white text-xs font-semibold"
                  />
                </div>
                <label className="flex items-start gap-2 text-[11px] font-semibold text-[#0b1f3a] cursor-pointer">
                  <input type="checkbox" checked={qrVerified} onChange={e => setQrVerified(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[#2563eb]" />
                  <span>POS terminal approved ({formatPaymentDisplay(paymentMethod, activeRide.cardBrand, activeRide.cardLast4)}).</span>
                </label>
              </div>
            )}

            <Button
              className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
              onClick={onCompleteTrip}
            >
              Complete Trip &amp; Record Ledger ({peso(netSettlementPhp)})
            </Button>
          </div>
        )}
      </div>

      <SosEmergencyButton
        bookingId={activeRide.id}
        locationLabel={vehicle?.location || activeRide.pickup}
      />
    </div>
  );
}
