import React from 'react';
import { Banknote, MessageSquare, Phone, QrCode } from 'lucide-react';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso, statusLabel } from '@/lib/utils.js';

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
    <div className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(15,42,42,0.08)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.14em] text-[#6b8b82]">
            ACTIVE RIDE · {activeRide.id} · {activeRide.channel?.toUpperCase()}
          </div>
          <h3 className="mt-0.5 text-[16px] font-extrabold text-[#12332c]">{statusLabel(activeRide.status)}</h3>
        </div>
        <StatusBadge status={activeRide.status} className="shrink-0 px-2.5 py-0.5 text-[10px] font-bold" />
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
        heightClass="h-[138px]"
      />

      <RouteTimeline pickup={activeRide.pickup} dropoff={activeRide.dropoff} compact />

      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <InitialsAvatar name={activeRide.passenger} color="#184a3a" size="sm" />
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-[#12332c]">{activeRide.passenger}</div>
            <div className="truncate text-[10.5px] text-[#608077]">
              {activeRide.passengerPhoneMasked || 'Verified Passenger'} · {activeRide.payment}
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

      <div>
        {activeRide.status === 'confirmed' && (
          <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => onAdvanceStage(activeRide.id, 'driver-en-route')}>
            Start En Route to Pickup
          </Button>
        )}
        {activeRide.status === 'driver-en-route' && (
          <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => onAdvanceStage(activeRide.id, 'arrived')}>
            Mark Arrived at Pickup
          </Button>
        )}
        {activeRide.status === 'arrived' && (
          <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => onAdvanceStage(activeRide.id, 'in-progress')}>
            Start Trip (In Progress)
          </Button>
        )}
        {activeRide.status === 'in-progress' && (
          <div className="space-y-3 rounded-xl border border-[#dfeae5] bg-[#f9fcfb] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-extrabold tracking-[0.12em] text-[#527369]">
                SETTLE METER FARE & PAYMENT
              </span>
              <span className="rounded-full bg-[#e3f3ec] px-2.5 py-0.5 text-xs font-extrabold text-[#144736] tabular-nums">
                Net {peso(netSettlementPhp)}
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <Label className="text-[11px] font-bold text-[#527369]">Final Fare (Authorized Meter ₱)</Label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={fareInput}
                  onChange={e => setFareInput(e.target.value)}
                  className="mt-1 h-9.5 text-sm font-extrabold tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Discount Type</Label>
                  <Select
                    value={discountReason}
                    onChange={e => onDiscountReasonChange(e.target.value)}
                    className="mt-1 h-9 w-full text-xs font-semibold text-[#184037]"
                  >
                    <option value="None">None</option>
                    <option value="Senior Citizen (20%)">Senior Citizen (20%)</option>
                    <option value="PWD (20%)">PWD (20%)</option>
                    <option value="Student (20%)">Student (20%)</option>
                    <option value="Authorized promo">Custom authorized</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Discount (₱)</Label>
                  <Input
                    type="number"
                    min="0"
                    max={Number(fareInput) || 0}
                    value={discountInput}
                    onChange={e => setDiscountInput(e.target.value)}
                    className="mt-1 h-9 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {['Cash', 'QR Ph'].map(p => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPaymentMethod(p)}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer',
                    paymentMethod === p
                      ? 'border-[#184a3a] bg-[#eff8f4] text-[#144736] ring-1 ring-[#184a3a]'
                      : 'border-[#e3ece8] bg-white text-[#5c7c73]',
                  )}
                >
                  {p === 'Cash' ? <Banknote size={14} /> : <QrCode size={14} />}
                  <span>{p}</span>
                </button>
              ))}
            </div>

            {paymentMethod === 'QR Ph' && (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs">
                <div>
                  <Label className="text-[10.5px] font-bold text-amber-900">QR Ph Merchant Receipt Ref</Label>
                  <Input value={qrReceiptRef} onChange={e => setQrReceiptRef(e.target.value)} className="mt-1 h-8.5 bg-white text-xs font-semibold" />
                </div>
                <label className="flex items-start gap-2 text-[11px] font-bold text-amber-900 cursor-pointer">
                  <input type="checkbox" checked={qrVerified} onChange={e => setQrVerified(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[#184a3a]" />
                  <span>I verified the actual QR Ph merchant receipt.</span>
                </label>
              </div>
            )}

            <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={onCompleteTrip}>
              Complete Trip & Record Ledger ({peso(netSettlementPhp)})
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
