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
      className="group flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-2 py-3 text-center shadow-xs transition hover:border-[#0f523e]/35 hover:bg-slate-50/70 cursor-pointer"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0f523e] transition group-hover:bg-[#0f523e] group-hover:text-white">
        <Icon size={17} />
      </div>
      <span className="text-xs font-semibold text-slate-900">{label}</span>
      {sub && <span className="text-[11px] text-slate-500">{sub}</span>}
    </button>
  );
}

/**
 * Passenger Home Page displaying calm greeting, progressive ride booking flow,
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-bold leading-tight tracking-tight text-slate-900">
            Hello, <span className="text-[#0f523e]">{firstName}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">Valencia ↔ Malaybalay corridor</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0f523e] tabular-nums">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {eligibleDriversCount} EVs ready
        </span>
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
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <QuickAction icon={Route} label="My Trips" sub={`${passengerTripsCount} total`} onClick={() => onNavigateTab('trips')} />
          <QuickAction icon={Wallet} label="Payments" sub={`${passengerPaymentsCount} receipts`} onClick={() => onNavigateTab('payments')} />
          <QuickAction icon={Shield} label="Account" sub="Profile & ID" onClick={() => onNavigateTab('account')} />
        </div>
      )}
    </div>
  );
}
