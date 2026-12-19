import React from 'react';
import { History, ShieldCheck, Zap } from 'lucide-react';
import ActiveRideTracker from '@/user/components/ActiveRideTracker.jsx';
import BookingForm from '@/user/components/BookingForm.jsx';
import TripReceiptCard from '@/user/components/TripReceiptCard.jsx';

/**
 * Primary Passenger Home screen: clean ride booking focus, live EV count,
 * active trip tracker, digital receipt, and quick safety/history utilities.
 */
export default function UserHomePage({
  firstName = 'Rider',
  eligibleDriversCount = 0,
  showTracking,
  showReceipt,
  canCreateRide,
  activePassengerTrip,
  passengerTripsCount = 0,
  onNavigateTab,
  onOpenSafety,
  bookingProps,
  trackingProps,
  receiptProps,
}) {
  return (
    <div className="space-y-3.5">
      {/* Compact Passenger Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500">Bukidnon EV Corridor</div>
          <h1 className="truncate text-lg font-bold tracking-tight text-[#0b1f3a]">
            Hi, {firstName}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>{eligibleDriversCount} EV{eligibleDriversCount === 1 ? '' : 's'} ready</span>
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

      {/* Slim Fare & Service Strip when ready to book */}
      {!showTracking && !showReceipt && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0b1f3a] via-[#123261] to-[#2563eb] px-4 py-3 text-white shadow-sm">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-200">
              <Zap size={12} className="text-[#60a5fa]" />
              <span>Zero-Emission Ride · Valencia ↔ Malaybalay</span>
            </div>
            <div className="mt-0.5 truncate text-xs font-medium text-white/95">
              Base ₱45 · ₱14/km · Verified cooperative drivers
            </div>
          </div>
        </div>
      )}

      {/* Main Action Card: Booking Form, Live Tracker, or Trip Receipt */}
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

      {/* Minimal Secondary Utilities */}
      {!showTracking && !showReceipt && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('trips')}
            className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
              <History size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0b1f3a]">Trip History</div>
              <div className="truncate text-[10.5px] text-slate-500">
                {passengerTripsCount} recorded {passengerTripsCount === 1 ? 'ride' : 'rides'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSafety}
            className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-xs transition hover:border-rose-200 hover:bg-rose-50/40 cursor-pointer"
          >
            <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldCheck size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0b1f3a]">Safety Center</div>
              <div className="truncate text-[10.5px] text-slate-500">24/7 dispatch &amp; SOS</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
