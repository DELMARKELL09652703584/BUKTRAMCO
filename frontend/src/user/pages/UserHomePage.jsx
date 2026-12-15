import React from 'react';
import { Route, Shield, Wallet } from 'lucide-react';
import ActiveRideTracker from '@/user/components/ActiveRideTracker.jsx';
import BookingForm from '@/user/components/BookingForm.jsx';
import TripReceiptCard from '@/user/components/TripReceiptCard.jsx';

function QuickAction({ icon: Icon, label, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-1 rounded-2xl border border-emerald-950/[0.07] bg-white px-2 py-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-[#b9d4c9] hover:bg-[#f8fcf9] cursor-pointer"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ebf6f1] text-[#184a3a] transition group-hover:bg-[#184a3a] group-hover:text-white">
        <Icon size={17} />
      </div>
      <span className="mt-0.5 text-[11px] font-extrabold text-[#163a35]">{label}</span>
      {sub && <span className="text-[9.5px] font-medium text-[#6d8c83]">{sub}</span>}
    </button>
  );
}

/**
 * Passenger Home Page displaying corridor greeting, ride booking form,
 * active tracking card, or completed trip receipt.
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
}) {
  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f3ec] px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-[0.12em] text-[#144736]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            VALENCIA ↔ MALAYBALAY
          </div>
          <h2 className="mt-1.5 text-[23px] font-extrabold leading-tight tracking-tight text-[#102924]">
            Hello, <span className="text-[#1b6d50]">{firstName}</span>
          </h2>
        </div>
        <div className="mt-1 rounded-xl border border-emerald-950/[0.08] bg-white px-2.5 py-1.5 text-right shadow-xs">
          <div className="text-[9px] font-bold uppercase tracking-wider text-[#6d8c83]">Nearby Fleet</div>
          <div className="text-xs font-extrabold text-[#144736] tabular-nums">
            {eligibleDriversCount} EVs ready
          </div>
        </div>
      </div>

      {!showTracking && !showReceipt && canCreateRide && (
        <BookingForm {...bookingProps} />
      )}

      {showTracking && activePassengerTrip && (
        <ActiveRideTracker trip={activePassengerTrip} {...trackingProps} />
      )}

      {showReceipt && activePassengerTrip && (
        <TripReceiptCard trip={activePassengerTrip} {...receiptProps} />
      )}

      {!showTracking && !showReceipt && (
        <div className="grid grid-cols-3 gap-2.5 pt-0.5">
          <QuickAction icon={Route} label="My Trips" sub={`${passengerTripsCount} total`} onClick={() => onNavigateTab('trips')} />
          <QuickAction icon={Wallet} label="Payments" sub={`${passengerPaymentsCount} receipts`} onClick={() => onNavigateTab('payments')} />
          <QuickAction icon={Shield} label="Account" sub="Profile & ID" onClick={() => onNavigateTab('account')} />
        </div>
      )}
    </div>
  );
}
