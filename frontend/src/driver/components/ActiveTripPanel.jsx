import { useApp } from '@/app/context.jsx';
import { Navigation } from 'lucide-react';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { formatPaymentDisplay, peso, statusLabel, USER_PAYMENT_METHODS } from '@/lib/utils.js';

const DRIVER_TRIP_STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver-en-route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in-progress', label: 'In Trip' },
  { key: 'completed', label: 'Settle' },
];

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
  saving,
}) {
  const { integrations, isOffline } = useApp();
  const hosted = integrations.hostedCheckout && activeRide.channel === 'app' && ['Debit Card','Credit Card','GCash'].includes(activeRide.payment);
  const destination = activeRide.status === 'in-progress' ? activeRide.dropoff : activeRide.pickup;
  const gps = destination?.match(/^GPS\s*\((-?\d+\.\d+),\s*(-?\d+\.\d+)\)$/i);
  const navigationTarget = gps ? gps[1] + ',' + gps[2] : destination + ', Bukidnon, Philippines';
  const numericFare = Number(fareInput);
  const validFare = Number.isSafeInteger(numericFare) && numericFare > 0 && numericFare <= 50000 && netSettlementPhp > 0;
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
        pickupName={activeRide.pickup}
        dropoffName={activeRide.dropoff}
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
            <InitialsAvatar name={activeRide.passenger} color="#087359" size="sm" />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#0b1f3a]">{activeRide.passenger}</div>
              <div className="truncate text-[11px] text-slate-500">
                {activeRide.passengerPhoneMasked || 'Passenger'} · {formatPaymentDisplay(activeRide.payment, activeRide.cardBrand, activeRide.cardLast4, activeRide.gcashPhoneMasked)}
              </div>
            </div>
          </div>
          <a href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(navigationTarget)} target="_blank" rel="noreferrer" className="ev-secondary" aria-label="Open directions"><Navigation size={16}/></a>
        </div>

        <RouteTimeline pickup={activeRide.pickup} dropoff={activeRide.dropoff} compact className="bg-transparent p-0" />
      </div>

      {/* Next Stage / Meter Settlement Controls */}
      <div>
        {['confirmed','accepted'].includes(activeRide.status) && (
          <Button disabled={saving}
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'driver-en-route')}
          >
            Start pickup
          </Button>
        )}
        {activeRide.status === 'driver-en-route' && (
          <Button disabled={saving}
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'arrived')}
          >
            Mark arrived
          </Button>
        )}
        {activeRide.status === 'arrived' && (
          <Button disabled={saving}
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]"
            onClick={() => onAdvanceStage(activeRide.id, 'in-progress')}
          >
            Passenger on board · Start trip
          </Button>
        )}
        {activeRide.status === 'in-progress' && (
          <form className="ev-stack" onSubmit={e => { e.preventDefault(); if (window.confirm('Complete this ride for ' + peso(netSettlementPhp) + ' via ' + paymentMethod + '?')) onCompleteTrip(); }}>
            <h2>Record the fare</h2>
            <label className="ev-field">Final meter fare (₱)
              <input type="number" min="1" max="50000" step="1" required inputMode="numeric" placeholder="Enter meter reading" value={fareInput} onChange={e => setFareInput(e.target.value)}/>
            </label>
            <label className="ev-field">Verified discount
              <select value={discountReason} onChange={e => onDiscountReasonChange(e.target.value)}>
                    <option value="None">None</option>
                    <option value="Senior Citizen (20%)">Senior Citizen (20%)</option>
                    <option value="PWD (20%)">PWD (20%)</option>
                    <option value="Student (20%)">Student (20%)</option>
                    <option value="Authorized promo">Custom authorized</option>
              </select>
            </label>
            {discountReason !== 'None' && <label className="ev-field">Discount (₱)
              <input type="number" min="0" step="1" max={Math.max(0,numericFare-1)} readOnly={discountReason.includes('20%')} value={discountInput} onChange={e => setDiscountInput(e.target.value)}/>
            </label>}
            <div className="ev-row"><strong>Total due</strong><strong className="text-2xl">{peso(netSettlementPhp)}</strong></div>
            {hosted ? <p className="ev-warning">The passenger will pay via {activeRide.payment} on PayMongo after you finish. Do not collect a second payment.</p> : <>
              <label className="ev-field">Payment received by
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>{USER_PAYMENT_METHODS.map(m => <option key={m.id}>{m.id}</option>)}</select>
              </label>
              {paymentMethod !== 'Cash' && <label className="ev-field">Merchant receipt reference
                <input required minLength={4} maxLength={64} autoComplete="off" placeholder="Receipt ID only" value={qrReceiptRef} onChange={e => setQrReceiptRef(e.target.value)}/>
              </label>}
              <label className="flex gap-3 items-center font-semibold"><input type="checkbox" className="size-5 accent-emerald-700" required checked={qrVerified} onChange={e => setQrVerified(e.target.checked)}/>
                {paymentMethod === 'Cash' ? 'I received the cash fare' : 'I verified the merchant receipt and amount'}
              </label>
            </>}
            <button className="ev-primary" type="submit" disabled={saving || !validFare || isOffline || (!hosted && !qrVerified)}>{saving ? 'Saving…' : 'Complete trip'}</button>
          </form>
        )}
      </div>

      <SosEmergencyButton
        bookingId={activeRide.id}
        locationLabel={vehicle?.location || activeRide.pickup}
      />
    </div>
  );
}
