import React from 'react';
import { ArrowUpRight, CalendarClock, Navigation, PlusCircle, Wallet, Wrench } from 'lucide-react';
import ActiveTripPanel from '@/driver/components/ActiveTripPanel.jsx';
import { peso } from '@/lib/utils.js';
import EvTelemetryCard from '@/driver/components/EvTelemetryCard.jsx';
import IncomingRequestCard from '@/driver/components/IncomingRequestCard.jsx';

export default function DriverTripsPage({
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
  saving, shiftTotalPhp, scheduledCount, onTabChange,
  onAdjustBattery,
  onPingGps,
  onOpenCharging,
  onStopCharging,
  onAcceptTrip,
  onOpenDecline,
  onAdvanceStage,
  onCompleteTrip,
  onOpenStreetHail,
  onOpenDowntime,
}) {
  return (
    <section className="ev-wide">
      <div className="ev-title"><h1>{activeRide ? 'Current trip' : 'My shift'}</h1>
        <p>{activeDriver?.name || 'Driver'} · {driverOnline ? 'Online' : 'Offline'} · {pendingRequests.length} pending request{pendingRequests.length === 1 ? '' : 's'}</p>
      </div>
      <div className="ev-grid">
        <div className="ev-stack">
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
          saving={saving}
        />
      )}

      {pendingRequests.map(req => (
        <IncomingRequestCard
          key={req.id}
          request={req}
          driverOnline={driverOnline}
          saving={saving}
          onAccept={onAcceptTrip}
          onOpenDecline={onOpenDecline}
        />
      ))}

          {!activeRide && !pendingRequests.length && <div className="ev-panel text-center">
            <Navigation className="mx-auto my-4" size={32}/>
            <h2>{!driverOnline ? 'Your shift is offline' : vehicle?.status === 'available' ? 'Ready for requests' : 'Vehicle unavailable'}</h2>
            <p>{vehicle?.status === 'maintenance' ? 'Your vehicle is on hold. Contact the fleet officer for clearance.' : activeCharging ? 'Finish charging before accepting a ride.' : driverOnline ? 'Your ride requests will appear here.' : 'Go online to start receiving ride requests.'}</p>
          </div>}
        </div>
        <aside className="ev-stack">
          {vehicle ? <>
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
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!driverOnline || vehicle?.status !== 'available'}
          onClick={onOpenStreetHail}
          className="flex items-center gap-2.5 rounded-2xl border border-[#dbe7e3] bg-white p-3 text-left shadow-xs transition hover:border-[#087359]/40 hover:bg-[#eaf7f2]/50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#087359] text-white">
            <PlusCircle size={16} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#103e37]">Street Hail</div>
            <div className="text-[11px] text-[#506c66]">Walk-in ride</div>
          </div>
        </button>

        <button
          type="button"
          disabled={Boolean(vehicle?.tripId || activeCharging || vehicle?.status === 'maintenance')}
          onClick={onOpenDowntime}
          className="flex items-center gap-2.5 rounded-2xl border border-[#dbe7e3] bg-white p-3 text-left shadow-xs transition hover:border-[#087359]/40 hover:bg-[#eaf7f2]/50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e4f5ec] text-[#04684d]">
            <Wrench size={16} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#103e37]">Downtime</div>
            <div className="text-[11px] text-[#506c66]">{vehicle?.status === 'maintenance' ? 'On hold' : 'Log a hold'}</div>
          </div>
        </button>
      </div>
          </> : <p className="ev-warning">Ask dispatch to assign your vehicle before starting a shift.</p>}
          <div className="ev-panel">
            <h2>Shift shortcuts</h2>
            <button type="button" className="ev-item" onClick={() => onTabChange('earnings')}>
              <span className="ev-badge"><Wallet /></span>
              <div>Collected today<small>{peso(shiftTotalPhp)} recorded</small></div>
              <ArrowUpRight size={17} />
            </button>
            <button type="button" className="ev-item" onClick={() => onTabChange('schedule')}>
              <span className="ev-badge"><CalendarClock /></span>
              <div>Scheduled rides<small>{scheduledCount} upcoming pickup{scheduledCount === 1 ? '' : 's'}</small></div>
              <ArrowUpRight size={17} />
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
