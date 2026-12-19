import React from 'react';
import { useApp } from '@/app/context.jsx';
import DriverAuthPage from '@/driver/pages/DriverAuthPage.jsx';
import { hasPermission } from '@/app/permissions.js';
import DriverModals from '@/driver/components/DriverModals.jsx';
import DriverLayout from '@/driver/layouts/DriverLayout.jsx';
import DriverEarningsPage from '@/driver/pages/DriverEarningsPage.jsx';
import DriverProfilePage from '@/driver/pages/DriverProfilePage.jsx';
import DriverSchedulePage from '@/driver/pages/DriverSchedulePage.jsx';
import DriverTripsPage from '@/driver/pages/DriverTripsPage.jsx';
import { findPilotLandmark, PILOT_LANDMARKS } from '@/lib/utils.js';
import './styles/driver.css';

/**
 * Driver Mobile App portal orchestrating trips, schedules, earnings/remittances,
 * EV telemetry, and shift duty controls inside the mobile hardware shell.
 */
export default function DriverApp() {
  const {
    currentUser, driverAuthenticated, strictAuthMode, isOffline, fleet, drivers, bookings, remittances, chargingStations, chargingSessions,
    switchDriverAccount, loginWithCredentials, logoutDriver, acceptTrip, declineTrip, advanceTrip, createStreetHail,
    updateDriverAvailability, updateVehicleTelemetry, startChargingSession, completeChargingSession,
    logDowntime, submitRemittance, pushToast,
  } = useApp();

  const role = currentUser?.role || 'driver';
  const canUpdateTrips = hasPermission(role, 'trips.update.assigned') || hasPermission('driver', 'trips.update.assigned');
  const canUpdateVehicle = hasPermission(role, 'vehicle.status.update.assigned') || hasPermission('driver', 'vehicle.status.update.assigned');
  const canUpdateAvailability = hasPermission(role, 'shift.availability.update.own') || hasPermission('driver', 'shift.availability.update.own');
  const canReadEarnings = hasPermission(role, 'earnings.read.own') || hasPermission('driver', 'earnings.read.own');

  const isSignedIn = Boolean(driverAuthenticated && currentUser && currentUser.role === 'driver');
  const activeDriver = drivers.find(d => d.id === currentUser?.driverId) || drivers[0] || null;
  const vehicle = activeDriver?.unit ? (fleet.find(u => u.id === activeDriver.unit) || null) : null;
  const driverTrips = bookings.filter(b => b.driverId === activeDriver?.id || b.selectedDriverId === activeDriver?.id);

  const pendingRequests = driverTrips.filter(b => b.status === 'pending');
  const activeRide = driverTrips.find(b => ['driver-en-route', 'arrived', 'in-progress'].includes(b.status))
    || driverTrips.find(b => b.status === 'confirmed' && !b.isScheduled)
    || null;
  const scheduledUpcoming = driverTrips.filter(b => b.status === 'confirmed' && b.isScheduled);
  const completedTodayTrips = driverTrips.filter(b => b.status === 'completed');

  const [tab, setTab] = React.useState('home');
  const [historyFilter, setHistoryFilter] = React.useState('all');
  const [settlementEdits, setSettlementEdits] = React.useState({});
  const tripId = activeRide?.id || 'none';
  const activeEdits = settlementEdits[tripId] || {};
  const fareInput = activeEdits.fareInput ?? String(activeRide?.fare || 75);
  const discountReason = activeEdits.discountReason ?? 'None';
  const discountInput = activeEdits.discountInput ?? '0';
  const paymentMethod = activeEdits.paymentMethod ?? (activeRide?.payment || 'Cash');
  const defaultRefPrefix = activeRide?.payment === 'GCash'
    ? 'GCASH'
    : activeRide?.payment === 'Credit Card'
      ? 'CC'
      : activeRide?.payment === 'Debit Card'
        ? 'DC'
        : 'QRPH';
  const qrReceiptRef = activeEdits.qrReceiptRef ?? (activeRide ? `${defaultRefPrefix}-${activeRide.id}` : '');
  const qrVerified = activeEdits.qrVerified ?? false;

  const patchSettlement = patch => setSettlementEdits(prev => ({
    ...prev,
    [tripId]: { ...(prev[tripId] || {}), ...patch },
  }));
  const setFareInput = val => patchSettlement({ fareInput: val });
  const setDiscountInput = val => patchSettlement({ discountInput: val });
  const setPaymentMethod = val => patchSettlement({ paymentMethod: val });
  const setQrReceiptRef = val => patchSettlement({ qrReceiptRef: val });
  const setQrVerified = val => patchSettlement({ qrVerified: val });

  const [declineModalTrip, setDeclineModalTrip] = React.useState(null);
  const [declineReason, setDeclineReason] = React.useState('Schedule conflict / recharging');
  const [gpsSharing, setGpsSharing] = React.useState(true);
  const [driverLoginOpen, setDriverLoginOpen] = React.useState(false);
  const [drvEmail, setDrvEmail] = React.useState('marco.reyes@buktramco.ph');
  const [drvPass, setDrvPass] = React.useState('buktramco2026');

  const [streetHailOpen, setStreetHailOpen] = React.useState(false);
  const [hailPickup, setHailPickup] = React.useState(vehicle?.location || 'Valencia City Plaza');
  const [hailDropoff, setHailDropoff] = React.useState('Valencia Public Market');
  const [hailPassenger, setHailPassenger] = React.useState('Street-hail passenger');
  const [hailPayment, setHailPayment] = React.useState('Cash');

  const [chargingOpen, setChargingOpen] = React.useState(false);
  const [stationId, setStationId] = React.useState('CHG-01');
  const [downtimeOpen, setDowntimeOpen] = React.useState(false);
  const [downtimeReason, setDowntimeReason] = React.useState('maintenance');
  const [downtimeNotes, setDowntimeNotes] = React.useState('');

  const [remitCash, setRemitCash] = React.useState('340');
  const [remitRef, setRemitRef] = React.useState('COOP-SHIFT-01');
  const [remitNotes, setRemitNotes] = React.useState('');

  const currentBattery = vehicle?.battery ?? 80;
  const driverOnline = Boolean(activeDriver?.online);
  const activeCharging = chargingSessions.find(s => s.vehicleId === vehicle?.id && s.status === 'charging');
  const vehicleId = vehicle?.id || '';
  const lastAutoGpsRef = React.useRef(0);
  const telemetryUpdaterRef = React.useRef(updateVehicleTelemetry);

  React.useEffect(() => {
    telemetryUpdaterRef.current = updateVehicleTelemetry;
  }, [updateVehicleTelemetry]);

  // Automatic continuous GPS tracking via geolocation.watchPosition while driver is online & sharing
  React.useEffect(() => {
    if (!isSignedIn || !driverOnline || !gpsSharing || !vehicleId || isOffline) return undefined;
    if (typeof navigator === 'undefined' || !navigator.geolocation?.watchPosition) return undefined;

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const now = Date.now();
        if (now - lastAutoGpsRef.current < 8000) return;
        lastAutoGpsRef.current = now;
        const speedKph = Number.isFinite(coords.speed) && coords.speed >= 0
          ? Math.round(coords.speed * 3.6)
          : 25;
        telemetryUpdaterRef.current(vehicleId, {
          lat: Number(coords.latitude.toFixed(6)),
          lng: Number(coords.longitude.toFixed(6)),
          speedKph,
        }).catch(() => {});
      },
      () => {
        // Silent fallback: driver still has manual Share GPS button if browser permission is denied
      },
      { enableHighAccuracy: true, maximumAge: 6000, timeout: 10000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isSignedIn, driverOnline, gpsSharing, vehicleId, isOffline]);

  const cashCollectedToday = completedTodayTrips.filter(t => t.payment === 'Cash').reduce((sum, t) => sum + Number(t.fare || 0), 0);
  const cardCollectedToday = completedTodayTrips.filter(t => ['Debit Card', 'Credit Card'].includes(t.payment)).reduce((sum, t) => sum + Number(t.fare || 0), 0);
  const qrCollectedToday = completedTodayTrips.filter(t => ['QR Ph', 'GCash'].includes(t.payment)).reduce((sum, t) => sum + Number(t.fare || 0), 0);
  const shiftTotalPhp = (activeDriver?.earnings || 0) + cashCollectedToday + cardCollectedToday + qrCollectedToday;

  const pickupPin = findPilotLandmark(activeRide?.pickup, PILOT_LANDMARKS[0]);
  const dropoffPin = findPilotLandmark(activeRide?.dropoff, PILOT_LANDMARKS[7]);

  const filteredHistory = driverTrips.filter(t => {
    if (historyFilter === 'completed') return t.status === 'completed';
    if (historyFilter === 'closed') return ['cancelled', 'declined'].includes(t.status);
    return true;
  });

  function handleDiscountReasonChange(reason) {
    const meter = Number(fareInput) || 0;
    const nextDiscount = reason.includes('20%')
      ? String(Math.round(meter * 0.2))
      : reason === 'None'
        ? '0'
        : discountInput;
    patchSettlement({ discountReason: reason, discountInput: nextDiscount });
  }

  async function pingGpsLocation() {
    if (!vehicle) return;
    const fallbackPing = async () => {
      const lat = 7.9064 + (Math.random() - 0.5) * 0.04;
      const lng = 125.0942 + (Math.random() - 0.5) * 0.03;
      await updateVehicleTelemetry(vehicle.id, { lat, lng, speedKph: 25 });
      pushToast(`Corridor GPS pinged for ${vehicle.id}`);
    };
    if (!navigator.geolocation) return fallbackPing();
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await updateVehicleTelemetry(vehicle.id, { lat: coords.latitude, lng: coords.longitude, speedKph: 28 });
        pushToast(`GPS shared for ${vehicle.id}`);
      },
      fallbackPing,
      { timeout: 5000 },
    );
  }

  async function completeTrip() {
    const meterFare = Number(fareInput);
    const authorizedDiscount = Number(discountInput || 0);
    if (!Number.isFinite(meterFare) || meterFare <= 0) {
      pushToast('Enter a valid authorized meter fare.', 'error');
      return;
    }
    if (!Number.isFinite(authorizedDiscount) || authorizedDiscount < 0 || authorizedDiscount > meterFare) {
      pushToast('Discount cannot exceed the meter fare.', 'error');
      return;
    }
    if (paymentMethod === 'QR Ph' && !qrVerified) {
      pushToast('Verify the actual QR Ph merchant receipt before completing.', 'error');
      return;
    }
    await advanceTrip(activeRide.id, 'completed', {
      meterFare,
      authorizedDiscount,
      discountReason,
      paymentMethod,
      cardBrand: activeRide.cardBrand || null,
      cardLast4: activeRide.cardLast4 || null,
      gcashNumber: activeRide.gcashPhoneMasked || null,
      qrReceiptRef,
      driverReceiptVerified: qrVerified,
    });
  }

  async function handleDriverLogin(e) {
    e.preventDefault();
    try {
      await loginWithCredentials(drvEmail, drvPass, true);
      setDriverLoginOpen(false);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  function handleDriverLogout() {
    logoutDriver();
    setTab('home');
  }

  async function confirmDecline(e) {
    e.preventDefault();
    if (!declineModalTrip) return;
    await declineTrip(declineModalTrip.id, declineReason);
    setDeclineModalTrip(null);
  }

  async function handleStreetHail(e) {
    e.preventDefault();
    const res = await createStreetHail({
      pickup: hailPickup,
      dropoff: hailDropoff,
      passenger: hailPassenger,
      payment: hailPayment,
      vehicleId: vehicle?.id,
    });
    if (res) {
      setStreetHailOpen(false);
      setTab('home');
    }
  }

  async function handleStartCharging(e) {
    e.preventDefault();
    if (!vehicle) return;
    const res = await startChargingSession({ vehicleId: vehicle.id, stationId, notes: 'Driver initiated shift charge' });
    if (res) setChargingOpen(false);
  }

  async function handleLogDowntime(e) {
    e.preventDefault();
    if (!vehicle || !downtimeNotes.trim()) return;
    await logDowntime({ vehicleId: vehicle.id, reason: downtimeReason, notes: downtimeNotes });
    setDowntimeNotes('');
    setDowntimeOpen(false);
  }

  async function handleSubmitRemittance(e) {
    e.preventDefault();
    await submitRemittance({
      cashCollectedPhp: Number(remitCash) || cashCollectedToday,
      qrCollectedPhp: qrCollectedToday,
      remittedAmountPhp: Number(remitCash) || cashCollectedToday,
      referenceNo: remitRef,
      notes: remitNotes,
    });
    setRemitNotes('');
  }

  const netSettlementPhp = Math.max(0, (Number(fareInput) || 0) - (Number(discountInput) || 0));

  if (!isSignedIn) {
    return (
      <DriverLayout isAuthenticated={false}>
        <DriverAuthPage />
      </DriverLayout>
    );
  }

  return (
    <>
      <DriverLayout
        vehicle={vehicle}
        activeDriver={activeDriver}
        canUpdateAvailability={canUpdateAvailability}
        driverOnline={driverOnline}
        currentBattery={currentBattery}
        activeCharging={activeCharging}
        pendingCount={pendingRequests.length}
        scheduledCount={scheduledUpcoming.length}
        activeTab={tab}
        onTabChange={setTab}
        onToggleAvailability={updateDriverAvailability}
      >
        {tab === 'home' && (
          <DriverTripsPage
            drivers={drivers}
            activeDriver={activeDriver}
            vehicle={vehicle}
            driverOnline={driverOnline}
            currentBattery={currentBattery}
            activeCharging={activeCharging}
            canUpdateVehicle={canUpdateVehicle}
            canUpdateTrips={canUpdateTrips}
            pendingRequests={pendingRequests}
            activeRide={activeRide}
            pickupPin={pickupPin}
            dropoffPin={dropoffPin}
            fareInput={fareInput}
            setFareInput={setFareInput}
            discountReason={discountReason}
            onDiscountReasonChange={handleDiscountReasonChange}
            discountInput={discountInput}
            setDiscountInput={setDiscountInput}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            qrReceiptRef={qrReceiptRef}
            setQrReceiptRef={setQrReceiptRef}
            qrVerified={qrVerified}
            setQrVerified={setQrVerified}
            netSettlementPhp={netSettlementPhp}
            strictAuthMode={strictAuthMode}
            onSwitchDriver={switchDriverAccount}
            onOpenLogin={() => setDriverLoginOpen(true)}
            onAdjustBattery={(id, battery) => updateVehicleTelemetry(id, { battery })}
            onPingGps={pingGpsLocation}
            onOpenCharging={() => setChargingOpen(true)}
            onStopCharging={completeChargingSession}
            onAcceptTrip={acceptTrip}
            onOpenDecline={setDeclineModalTrip}
            onAdvanceStage={advanceTrip}
            onCompleteTrip={completeTrip}
            onNotifyPassenger={pushToast}
            onOpenStreetHail={() => setStreetHailOpen(true)}
            onOpenDowntime={() => setDowntimeOpen(true)}
          />
        )}

        {tab === 'schedule' && (
          <DriverSchedulePage
            scheduledUpcoming={scheduledUpcoming}
            driverTrips={driverTrips}
            filteredHistory={filteredHistory}
            historyFilter={historyFilter}
            setHistoryFilter={setHistoryFilter}
            activeRide={activeRide}
            onStartScheduled={id => {
              advanceTrip(id, 'driver-en-route');
              setTab('home');
            }}
          />
        )}

        {tab === 'earnings' && (
          <DriverEarningsPage
            canReadEarnings={canReadEarnings}
            shiftTotalPhp={shiftTotalPhp}
            completedTodayCount={completedTodayTrips.length}
            activeDriver={activeDriver}
            cashCollectedToday={cashCollectedToday}
            cardCollectedToday={cardCollectedToday}
            qrCollectedToday={qrCollectedToday}
            remitCash={remitCash}
            setRemitCash={setRemitCash}
            remitRef={remitRef}
            setRemitRef={setRemitRef}
            remitNotes={remitNotes}
            setRemitNotes={setRemitNotes}
            onSubmitRemittance={handleSubmitRemittance}
            remittances={remittances}
          />
        )}

        {tab === 'profile' && (
          <DriverProfilePage
            activeDriver={activeDriver}
            currentUser={currentUser}
            driverTrips={driverTrips}
            vehicle={vehicle}
            driverOnline={driverOnline}
            gpsSharing={gpsSharing}
            setGpsSharing={setGpsSharing}
            chargingStations={chargingStations}
            onLogout={handleDriverLogout}
          />
        )}
      </DriverLayout>

      <DriverModals
        declineModalTrip={declineModalTrip}
        setDeclineModalTrip={setDeclineModalTrip}
        declineReason={declineReason}
        setDeclineReason={setDeclineReason}
        onConfirmDecline={confirmDecline}
        driverLoginOpen={driverLoginOpen}
        setDriverLoginOpen={setDriverLoginOpen}
        drvEmail={drvEmail}
        setDrvEmail={setDrvEmail}
        drvPass={drvPass}
        setDrvPass={setDrvPass}
        onDriverLogin={handleDriverLogin}
        streetHailOpen={streetHailOpen}
        setStreetHailOpen={setStreetHailOpen}
        hailPassenger={hailPassenger}
        setHailPassenger={setHailPassenger}
        hailPickup={hailPickup}
        setHailPickup={setHailPickup}
        hailDropoff={hailDropoff}
        setHailDropoff={setHailDropoff}
        hailPayment={hailPayment}
        setHailPayment={setHailPayment}
        onStreetHail={handleStreetHail}
        chargingOpen={chargingOpen}
        setChargingOpen={setChargingOpen}
        vehicle={vehicle}
        chargingStations={chargingStations}
        stationId={stationId}
        setStationId={setStationId}
        onStartCharging={handleStartCharging}
        downtimeOpen={downtimeOpen}
        setDowntimeOpen={setDowntimeOpen}
        downtimeReason={downtimeReason}
        setDowntimeReason={setDowntimeReason}
        downtimeNotes={downtimeNotes}
        setDowntimeNotes={setDowntimeNotes}
        onLogDowntime={handleLogDowntime}
      />
    </>
  );
}
