import React from 'react';
import { CarFront, Clock, QrCode, ShieldCheck } from 'lucide-react';
import ActiveRideTracker from '@/user/components/ActiveRideTracker.jsx';
import BookingForm from '@/user/components/BookingForm.jsx';
import TripReceiptCard from '@/user/components/TripReceiptCard.jsx';

function QuickAction({ icon: Icon, label, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-2 py-3 text-center shadow-xs transition hover:border-[#2563eb]/40 hover:bg-[#eff6ff]/40 cursor-pointer"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-[#0b1f3a] transition group-hover:bg-[#2563eb] group-hover:text-white">
        <Icon size={17} />
      </div>
      <span className="text-xs font-semibold text-[#0b1f3a]">{label}</span>
      {sub && <span className="text-[10.5px] text-slate-500">{sub}</span>}
    </button>
  );
}

/**
 * Slide 4 Passenger Home Page featuring BUKIDNON, PH greeting, CHARGE FORWARD
 * hero card, Plan your ride booking flow, and My trips / Pay easily / Safety shortcuts.
 */
export default function UserHomePage({
  firstName,
  eligibleDriversCount,
  showTracking,
  showReceipt,
  canCreateRide,
  activePassengerTrip,
  bookingProps,
  trackingProps,
  receiptProps,
  passengerTripsCount,
  passengerPaymentsCount,
  onNavigateTab,
  onOpenSafety,
}) {
  const [bookingStep, setBookingStep] = React.useState(1);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#2563eb]">
            BUKIDNON, PH
          </div>
          <h2 className="mt-0.5 text-[24px] font-bold leading-tight tracking-tight text-[#0b1f3a]">
            Where to, {firstName}?
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Your local electric ride, just a tap away.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0b1f3a] shadow-xs tabular-nums">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {eligibleDriversCount} EVs ready
        </span>
      </div>

      {/* Royal Blue CHARGE FORWARD Hero Banner (Slide 4) */}
      {!showTracking && !showReceipt && bookingStep === 1 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563eb] via-[#2563eb] to-[#1d4ed8] p-4.5 text-white shadow-md shadow-blue-600/20">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-100">
                CHARGE FORWARD
              </div>
              <div className="mt-1 text-[17px] font-bold leading-snug tracking-tight">
                A better way to move Bukidnon.
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-blue-100/90">
                Locally operated. Fully electric. Built for your everyday journey.
              </p>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20">
              <CarFront size={24} strokeWidth={1.8} />
            </div>
          </div>
        </div>
      )}

      {!showTracking && !showReceipt && canCreateRide && (
        <BookingForm {...bookingProps} onStepChange={setBookingStep} />
      )}

      {showTracking && activePassengerTrip && (
        <ActiveRideTracker trip={activePassengerTrip} {...trackingProps} />
      )}

      {showReceipt && activePassengerTrip && (
        <TripReceiptCard trip={activePassengerTrip} {...receiptProps} />
      )}

      {!showTracking && !showReceipt && bookingStep === 1 && (
        <div className="grid grid-cols-3 gap-2.5 pt-0.5">
          <QuickAction icon={Clock} label="My trips" sub={`${passengerTripsCount} total`} onClick={() => onNavigateTab('trips')} />
          <QuickAction icon={QrCode} label="Pay easily" sub={`${passengerPaymentsCount} receipts`} onClick={() => onNavigateTab('payments')} />
          <QuickAction icon={ShieldCheck} label="Safety" sub="SOS & help" onClick={onOpenSafety} />
        </div>
      )}
    </div>
  );
}
