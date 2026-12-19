import React from 'react';
import { ShieldCheck, Zap } from 'lucide-react';
import ActiveRideTracker from '@/user/components/ActiveRideTracker.jsx';
import BookingForm from '@/user/components/BookingForm.jsx';
import TripReceiptCard from '@/user/components/TripReceiptCard.jsx';

/**
 * Primary Passenger Home Dashboard: clean greeting header, live EV availability,
 * uncluttered step-by-step ride booking card, live trip tracker, and 24/7 safety access.
 */
export default function UserHomePage({
  firstName = 'Rider',
  eligibleDriversCount = 0,
  showTracking,
  showReceipt,
  canCreateRide,
  activePassengerTrip,
  onOpenSafety,
  bookingProps,
  trackingProps,
  receiptProps,
}) {
  return (
    <div className="space-y-3">
      {/* Clean Welcoming Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">Valencia ↔ Malaybalay EV Taxi</div>
          <h1 className="truncate font-sans text-[19px] font-bold tracking-tight text-[#0b1f3a]">
            Hi, {firstName}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>{eligibleDriversCount} EV{eligibleDriversCount === 1 ? '' : 's'} nearby</span>
          </span>
          <button
            type="button"
            onClick={onOpenSafety}
            aria-label="Open safety and SOS center"
            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
          >
            <ShieldCheck size={12} />
            <span>SOS</span>
          </button>
        </div>
      </div>

      {/* Focused Main Card */}
      {!showTracking && !showReceipt && canCreateRide && (
        <BookingForm {...bookingProps} />
      )}

      {showTracking && activePassengerTrip && (
        <ActiveRideTracker
          trip={activePassengerTrip}
          {...trackingProps}
        />
      )}

      {showReceipt && activePassengerTrip && (
        <TripReceiptCard
          trip={activePassengerTrip}
          {...receiptProps}
        />
      )}

      {/* Clean Single-Line Corridor Info & Safety Bar */}
      {!showTracking && !showReceipt && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[11px] shadow-2xs">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Zap size={13} className="shrink-0 text-[#2563eb]" />
            <span>
              <strong className="font-semibold text-[#0b1f3a]">₱45 base</strong> · ₱14/km meter rate
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSafety}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-rose-700 hover:underline cursor-pointer"
          >
            <ShieldCheck size={12} />
            <span>24/7 Safety</span>
          </button>
        </div>
      )}
    </div>
  );
}
