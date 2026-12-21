import React from 'react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { findPilotLandmark } from '@/lib/utils.js';
import UserModals from '@/user/components/UserModals.jsx';
import UserLayout from '@/user/layouts/UserLayout.jsx';
import UserAccountPage from '@/user/pages/UserAccountPage.jsx';
import UserAuthPage from '@/user/pages/UserAuthPage.jsx';
import UserHomePage from '@/user/pages/UserHomePage.jsx';
import UserPaymentsPage from '@/user/pages/UserPaymentsPage.jsx';
import UserTripsPage from '@/user/pages/UserTripsPage.jsx';
import './styles/user.css';

function defaultScheduleDateTime() {
  const d = new Date(Date.now() + 10 * 3600 * 1000).toISOString();
  return {
    date: d.slice(0, 10),
    time: d.slice(11, 16),
  };
}

/**
 * User / Client Mobile App root coordinator.
 * Connects central context state to UserLayout, pages, components, and modals.
 */
export default function UserApp() {
  const {
    currentUser, passengerAuthenticated, bookings, fleet, serviceAreas, ledger, fetchEligibleDrivers, isOffline,
    createBooking, selectBookingDriver, cancelBooking, submitFeedback, loginWithCredentials,
    registerPassenger, logoutPassenger, updateProfile, pushToast,
  } = useApp();
  const canCreateRide = hasPermission(currentUser?.role, 'rides.create.own');
  const [defaults] = React.useState(() => defaultScheduleDateTime());
  const [pickup, setPickup] = React.useState('Valencia City Plaza');
  const [dropoff, setDropoff] = React.useState('Malaybalay Public Market');
  const [pinTarget, setPinTarget] = React.useState('dropoff');
  const [scheduleMode, setScheduleMode] = React.useState('now');
  const [scheduleDate, setScheduleDate] = React.useState(defaults.date);
  const [scheduleTime, setScheduleTime] = React.useState(defaults.time);
  const [selectedDriverId, setSelectedDriverId] = React.useState('');
  const [payment, setPayment] = React.useState('Cash');
  const [submitting, setSubmitting] = React.useState(false);
  const [tripId, setTripId] = React.useState(null);
  const [attempt, setAttempt] = React.useState(0);
  const [quote, setQuote] = React.useState(null);
  const [discountNote, setDiscountNote] = React.useState('None');
  const [locationStatus, setLocationStatus] = React.useState('');
  const [tab, setTab] = React.useState(() => new URLSearchParams(window.location.search).has('payment') ? 'payments' : 'home');
  const [tripFilter, setTripFilter] = React.useState('all');
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState('');
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = React.useState(false);
  const [bookingDismissed, setBookingDismissed] = React.useState(false);

  const [authMode, setAuthMode] = React.useState(() => (passengerAuthenticated ? 'profile' : 'login'));
  const [loginEmail, setLoginEmail] = React.useState('');
  const [loginPass, setLoginPass] = React.useState('');
  const [regName, setRegName] = React.useState('');
  const [regEmail, setRegEmail] = React.useState('');
  const [regPhone, setRegPhone] = React.useState('');
  const [regPass, setRegPass] = React.useState('');
  const [regOtp, setRegOtp] = React.useState('');
  const [regConsent, setRegConsent] = React.useState(false);
  const [authSubmitting, setAuthSubmitting] = React.useState(false);
  const [authError, setAuthError] = React.useState('');
  const [editNameOverride, setEditNameOverride] = React.useState(null);
  const [editPhone, setEditPhone] = React.useState('');
  const editName = editNameOverride ?? (currentUser?.fullName || '');

  const isSignedIn = Boolean(passengerAuthenticated && currentUser && currentUser.role === 'passenger');

  const scheduledMs = Date.parse(scheduleDate + 'T' + scheduleTime + ':00+08:00');
  const scheduledIso = scheduleMode === 'scheduled' && Number.isFinite(scheduledMs) ? new Date(scheduledMs).toISOString() : null;
  const outsidePilot = /maramag|don carlos|quezon/i.test(pickup + ' ' + dropoff);
  const passengerTrips = bookings.filter(b => b.passengerUserId === currentUser?.id);
  const live = passengerTrips.filter(t => !['completed','cancelled'].includes(t.status));
  const activeTripCount = live.length;
  const focused = passengerTrips.find(b => b.id === tripId && b.status !== 'cancelled');
  const activePassengerTrip = focused || live[0] || (!bookingDismissed && passengerTrips[0]?.status === 'completed' && !passengerTrips[0].feedback ? passengerTrips[0] : null);
  const showReceipt = activePassengerTrip?.status === 'completed';
  const showTracking = Boolean(activePassengerTrip && !showReceipt);
  const assignedUnit = ['confirmed','accepted','driver-en-route','arrived','in-progress'].includes(activePassengerTrip?.status)
    ? fleet.find(v => v.id === activePassengerTrip.unit && v.plate) : null;
  const passengerPayments = ledger.filter(tx => passengerTrips.some(b => b.id === tx.trip));
  const routePickup = activePassengerTrip?.pickup || pickup;
  const routeDropoff = activePassengerTrip?.dropoff || dropoff;
  const pickupPin = findPilotLandmark(routePickup);
  const dropoffPin = findPilotLandmark(routeDropoff);
  const routeTime = activePassengerTrip ? activePassengerTrip.scheduledAtIso : scheduledIso;
  const routeKey = JSON.stringify([routePickup, routeDropoff, routeTime]);
  const fleetKey = JSON.stringify(fleet.map(v => [v.id, v.status, v.rangeKm]));
  React.useEffect(() => {
    if (!isSignedIn || showReceipt || isOffline || tab !== 'home' || !routePickup.trim() || !routeDropoff.trim()) return;
    let ignore = false;
    const timer = setTimeout(async () => {
      const result = await fetchEligibleDrivers({ pickup: routePickup, dropoff: routeDropoff, scheduledAt: routeTime });
      if (!ignore) setQuote({ ...result, routeKey });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [isSignedIn, tab, showReceipt, isOffline, attempt, fleetKey, routeKey, routePickup, routeDropoff, routeTime, fetchEligibleDrivers]);
  const currentQuote = quote?.routeKey === routeKey ? quote : null;
  const driverCards = currentQuote?.drivers || [];
  const eligibleDrivers = driverCards.filter(d => d.eligible);
  const effectiveSelectedDriver = selectedDriverId ? eligibleDrivers.find(d => d.id === selectedDriverId) : eligibleDrivers[0];
  const eligibleDriversCount = eligibleDrivers.length;
  const estDistanceKm = currentQuote?.distanceKm;
  const fareEstimate = currentQuote?.fare;
  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('Location unavailable. Select a service stop on the map or below.');
      return;
    }
    setLocationStatus('Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPickup(`GPS (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
        setLocationStatus('GPS coordinates added to pickup.');
      },
      () => setLocationStatus('Location permission declined. Tap a landmark pin to set pickup.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }

  function handleLandmarkPinClick(name) {
    if (pinTarget === 'pickup') {
      setPickup(name);
      setPinTarget('dropoff');
    } else {
      setDropoff(name);
    }
  }

  function swapRouteEndpoints() {
    const nextPickup = dropoff;
    const nextDropoff = pickup;
    setPickup(nextPickup);
    setDropoff(nextDropoff);
  }
  function confirmCancellation(id, reason) {
    if (window.confirm('Cancel ride ' + id + '? Your driver will be notified.')) return cancelBooking(id, reason);
  }

  async function submit(e) {
    e.preventDefault();
    if (submitting || !effectiveSelectedDriver || outsidePilot) return;
    if (scheduleMode === 'scheduled' && (!scheduledIso || scheduledMs <= Date.now())) {
      pushToast('Choose a future pickup time.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createBooking({
        pickup: pickup.trim(), dropoff: dropoff.trim(), payment, discountNote,
        selectedDriverId: effectiveSelectedDriver.id, scheduledAt: scheduledIso,
      });
      if (created) {
        setTripId(created.id);
        setBookingDismissed(false);
        setRating(0);
        setComment('');
      }
    } finally { setSubmitting(false); }
  }

  async function handleSendRating() {
    if (!activePassengerTrip || !rating) return;
    if (await submitFeedback(activePassengerTrip.id, rating, comment)) {
      setRating(0);
      setComment('');
    }
  }

  async function handlePassengerLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await loginWithCredentials(loginEmail, loginPass, true, ['user', 'driver']);
      setLoginPass('');
      setEditNameOverride(null);
      setAuthMode('profile');
      setTab('home');
    } catch (err) {
      setAuthError(err.message);
      pushToast(err.message, 'error');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handlePassengerRegister(e) {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await registerPassenger({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPass,
        otpCode: regOtp,
        ra10173Consent: regConsent,
      });
      setRegPass('');
      setRegOtp('');
      setEditNameOverride(null);
      setAuthMode('profile');
      setTab('home');
    } catch (err) {
      setAuthError(err.message);
      pushToast(err.message, 'error');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handlePassengerLogout() {
    logoutPassenger();
    setPayment('Cash');
    setTripId(null);
    setEditPhone('');
    setEditNameOverride(null);
    setAuthError('');
    setAuthMode('login');
    setTab('home');
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    const result = await updateProfile({ fullName: editName.trim(), phone: editPhone });
    if (result) { setEditNameOverride(null); setEditPhone(''); }
    return result;
  }

  if (!isSignedIn) {
    return (
      <UserLayout
        fullName={currentUser?.fullName}
        activeTripCount={0}
        activeTab="home"
        onTabChange={setTab}
        isAuthenticated={false}
      >
        <UserAuthPage
          authMode={authMode}
          setAuthMode={mode => { setAuthError(''); setAuthMode(mode); }}
          loginEmail={loginEmail}
          setLoginEmail={setLoginEmail}
          loginPass={loginPass}
          setLoginPass={setLoginPass}
          onLogin={handlePassengerLogin}
          regName={regName}
          setRegName={setRegName}
          regEmail={regEmail}
          setRegEmail={setRegEmail}
          regPhone={regPhone}
          setRegPhone={setRegPhone}
          regPass={regPass}
          setRegPass={setRegPass}
          regOtp={regOtp}
          setRegOtp={setRegOtp}
          regConsent={regConsent}
          setRegConsent={setRegConsent}
          onRegister={handlePassengerRegister}
          submitting={authSubmitting}
          errorMessage={authError}
        />
      </UserLayout>
    );
  }

  return (
    <>
      <UserLayout
        fullName={currentUser?.fullName}
        activeTripCount={activeTripCount}
        activeTab={tab}
        onTabChange={setTab}
        isAuthenticated
      >
        {tab === 'home' && (
          <UserHomePage
            firstName={(currentUser?.fullName || 'Rider').split(' ')[0]}
            eligibleDriversCount={eligibleDriversCount}
            showTracking={showTracking}
            showReceipt={showReceipt}
            canCreateRide={canCreateRide}
            activePassengerTrip={activePassengerTrip}
            passengerTripsCount={passengerTrips.length}
            passengerPaymentsCount={passengerPayments.length}
            onNavigateTab={setTab}
            onOpenSafety={() => setSafetyModalOpen(true)}
            bookingProps={{
              pickup,
              setPickup,
              dropoff,
              setDropoff,
              pinTarget,
              setPinTarget,
              pickupPin,
              dropoffPin,
              onLandmarkClick: handleLandmarkPinClick,
              onUseGps: useCurrentLocation,
              onSwapRoute: swapRouteEndpoints,
              locationStatus,
              scheduleMode,
              setScheduleMode,
              scheduleDate,
              setScheduleDate,
              scheduleTime,
              setScheduleTime,
              driverCards,
              quoteError: currentQuote?.error,
              onRetryQuote: () => { setQuote(null); setAttempt(n => n + 1); },
              eligibleDriversCount,
              effectiveSelectedDriver,
              onSelectDriver: setSelectedDriverId,
              fleet,
              estDistanceKm,
              fareEstimate,
              outsidePilot,
              payment,
              setPayment, submitting, isOffline,
              discountNote,
              setDiscountNote,
              onOpenQrModal: () => setQrModalOpen(true),
              onSubmit: submit,
            }}
            trackingProps={{
              pickupPin,
              dropoffPin,
              assignedUnit,
              driverCards,
              onSelectDriver: selectBookingDriver,
              onOpenQrModal: () => setQrModalOpen(true),
              onCancelBooking: confirmCancellation,
            }}
            receiptProps={{
              transaction: passengerPayments.find(tx => tx.trip === activePassengerTrip?.id),
              rating,
              setRating,
              comment,
              setComment,
              onSubmitRating: handleSendRating,
              onBookAnother: () => {
                setBookingDismissed(true);
                setTripId(null);
                setRating(0);
                setComment('');
              },
            }}
          />
        )}

        {tab === 'trips' && (
          <UserTripsPage
            passengerTrips={passengerTrips}
            activeTripCount={activeTripCount}
            tripFilter={tripFilter}
            setTripFilter={setTripFilter}
            onTrackLive={id => {
              setBookingDismissed(false);
              setRating(0); setComment(''); setTripId(id);
              setTab('home');
            }}
            onCancelBooking={confirmCancellation}
            onBookRide={() => setTab('home')}
          />
        )}

        {tab === 'payments' && (
          <UserPaymentsPage
            passengerPayments={passengerPayments}
            preferredPayment={payment}
            setPreferredPayment={setPayment}
            onOpenQrModal={() => setQrModalOpen(true)}
            onUseForBooking={() => {
              pushToast(payment + ' selected for your next ride.');
              setTab('home');
            }}
          />
        )}

        {tab === 'account' && (
          <UserAccountPage
            currentUser={currentUser}
            passengerTrips={passengerTrips}
            serviceAreas={serviceAreas}
            onPayments={() => setTab('payments')}
            editName={editName}
            setEditName={setEditNameOverride}
            editPhone={editPhone}
            setEditPhone={setEditPhone}
            onSaveProfile={handleProfileSave}
            onLogout={handlePassengerLogout}
          />
        )}
      </UserLayout>

      <UserModals
        qrModalOpen={qrModalOpen}
        setQrModalOpen={setQrModalOpen}
        safetyModalOpen={safetyModalOpen}
        setSafetyModalOpen={setSafetyModalOpen}
        activeTrip={activePassengerTrip}
      />
    </>
  );
}
