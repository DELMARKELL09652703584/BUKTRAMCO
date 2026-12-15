import React from 'react';
import { Navigation, PlusCircle, Wrench } from 'lucide-react';
import ActiveTripPanel from '@/driver/components/ActiveTripPanel.jsx';
import DriverIdentityBar from '@/driver/components/DriverIdentityBar.jsx';
import EvTelemetryCard from '@/driver/components/EvTelemetryCard.jsx';
import IncomingRequestCard from '@/driver/components/IncomingRequestCard.jsx';

/**
 * Primary Driver Mobile App tab showing shift identity, EV telemetry,
 * incoming booking requests, active trip progression, and walk-in quick actions.
 */
export default function DriverTripsPage({
  drivers,
  activeDriver,
  vehicle,
  driverOnline,
  currentBattery,
  activeCharging,
  canUpdateVehicle,
  canUpdateTrips,
  pendingRequests,
  activeRide,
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
  strictAuthMode,
  onSwitchDriver,
  onOpenLogin,
  onAdjustBattery,
  onPingGps,
  onOpenCharging,
  onStopCharging,
  onAcceptTrip,
  onOpenDecline,
  onAdvanceStage,
  onCompleteTrip,
  onNotifyPassenger,
  onOpenStreetHail,
  onOpenDowntime,
}) {
  return (
    <div className="space-y-3.5">
      <DriverIdentityBar
        drivers={drivers}
        activeDriver={activeDriver}
        driverOnline={driverOnline}
        strictAuthMode={strictAuthMode}
        onSwitchDriver={onSwitchDriver}
        onOpenLogin={onOpenLogin}
      />

      <EvTelemetryCard
        vehicle={vehicle}
        currentBattery={currentBattery}
        activeCharging={activeCharging}
        canUpdateVehicle={canUpdateVehicle}
        onAdjustBattery={onAdjustBattery}
        onPingGps={onPingGps}
        onOpenCharging={onOpenCharging}
        onStopCharging={onStopCharging}
      />

      {pendingRequests.map(req => (
        <IncomingRequestCard
          key={req.id}
          request={req}
          driverOnline={driverOnline}
          onAccept={onAcceptTrip}
          onOpenDecline={onOpenDecline}
        />
      ))}

      {activeRide && canUpdateTrips && (
        <ActiveTripPanel
          activeRide={activeRide}
          vehicle={vehicle}
          pickupPin={pickupPin}
          dropoffPin={dropoffPin}
          fareInput={fareInput}
          setFareInput={setFareInput}
          discountReason={discountReason}
          onDiscountReasonChange={onDiscountReasonChange}
          discountInput={discountInput}
          setDiscountInput={setDiscountInput}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          qrReceiptRef={qrReceiptRef}
          setQrReceiptRef={setQrReceiptRef}
          qrVerified={qrVerified}
          setQrVerified={setQrVerified}
          netSettlementPhp={netSettlementPhp}
          onAdvanceStage={onAdvanceStage}
          onCompleteTrip={onCompleteTrip}
          onNotifyPassenger={onNotifyPassenger}
        />
      )}

      {!activeRide && pendingRequests.length === 0 && (
        <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-5 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf6f0] text-[#184a3a]">
            <Navigation size={22} />
          </div>
          <div className="mt-2.5 text-sm font-extrabold text-[#12332c]">
            {driverOnline ? 'Ready for Passenger Requests' : 'Shift Currently Offline'}
          </div>
          <p className="mt-1 text-xs text-[#608077]">
            {driverOnline
              ? 'Your EV unit is visible to passengers booking on Valencia ↔ Malaybalay.'
              : 'Toggle Online at the top right to start receiving passenger bookings.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!driverOnline || vehicle?.status !== 'available'}
          onClick={onOpenStreetHail}
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-950/[0.08] bg-white p-3 text-left shadow-xs transition hover:bg-[#f6fbf8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#184a3a] text-white">
            <PlusCircle size={16} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#12332c]">Street Hail</div>
            <div className="truncate text-[10px] text-[#6d8c83]">Log walk-in ride</div>
          </div>
        </button>

        <button
          type="button"
          disabled={Boolean(vehicle?.tripId)}
          onClick={onOpenDowntime}
          className="flex items-center gap-2.5 rounded-2xl border border-emerald-950/[0.08] bg-white p-3 text-left shadow-xs transition hover:bg-[#f6fbf8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef4f1] text-[#184a3a]">
            <Wrench size={16} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#12332c]">Downtime</div>
            <div className="truncate text-[10px] text-[#6d8c83]">Log hold / check</div>
          </div>
        </button>
      </div>
    </div>
  );
}
