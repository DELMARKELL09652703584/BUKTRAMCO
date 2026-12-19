import React from 'react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import {
  estimateDemoFare,
  findPilotLandmark,
  isCardPaymentMethod,
  PILOT_LANDMARKS,
  validateCardPayment,
  validateGcashPayment,
} from '@/lib/utils.js';
import UserModals from '@/user/components/UserModals.jsx';
import UserLayout from '@/user/layouts/UserLayout.jsx';
import UserAccountPage from '@/user/pages/UserAccountPage.jsx';
import UserAuthPage from '@/user/pages/UserAuthPage.jsx';
import UserHomePage from '@/user/pages/UserHomePage.jsx';
import UserPaymentsPage from '@/user/pages/UserPaymentsPage.jsx';
import UserTripsPage from '@/user/pages/UserTripsPage.jsx';
import './styles/user.css';

function defaultScheduleDateTime() {
  const d = new Date(Date.now() + 2 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:00`,
  };
}

/**
 * User / Client Mobile App root coordinator.
 * Connects central context state to UserLayout, pages, components, and modals.
 */
export default function UserApp() {
  const {
    currentUser, passengerAuthenticated, bookings, drivers, bookingSchedules, rangePolicy, fleet, serviceAreas, governance, notifications, ledger,
    savedCards, saveCard, deleteSavedCard,
    createBooking, selectBookingDriver, cancelBooking, submitFeedback, setActiveTripId, loginWithCredentials,
    registerPassenger, logoutPassenger, updateProfile, markAllNotificationsRead, pushToast,
  } = useApp();

  const role = currentUser?.role || 'passenger';
  const canCreateRide = hasPermission(role, 'rides.create.own') || hasPermission('user', 'rides.create.own');

  const [defaults] = React.useState(() => defaultScheduleDateTime());
  const [pickup, setPickup] = React.useState('Valencia City Plaza');
  const [dropoff, setDropoff] = React.useState('Malaybalay Public Market');
  const [pinTarget, setPinTarget] = React.useState('dropoff');
  const [scheduleMode, setScheduleMode] = React.useState('now');
  const [scheduleDate, setScheduleDate] = React.useState(defaults.date);
  const [scheduleTime, setScheduleTime] = React.useState(defaults.time);
  const [selectedDriverId, setSelectedDriverId] = React.useState('DRV-01');
  const [payment, setPayment] = React.useState('Cash');
  const [cardBrand, setCardBrand] = React.useState('Visa');
  const [cardNumber, setCardNumber] = React.useState('');
  const [cardholderName, setCardholderName] = React.useState('');
  const [cardExpiry, setCardExpiry] = React.useState('');
  const [cardCvv, setCardCvv] = React.useState('');
  const [gcashNumber, setGcashNumber] = React.useState('');
  const [gcashAccountName, setGcashAccountName] = React.useState('');
  const [gcashEmail, setGcashEmail] = React.useState('');
  const [selectedSavedCardId, setSelectedSavedCardId] = React.useState(null);
  const [paymentErrors, setPaymentErrors] = React.useState({});
  const [savingCard, setSavingCard] = React.useState(false);
  const [discountNote, setDiscountNote] = React.useState('None');
  const [locationStatus, setLocationStatus] = React.useState('');
  const [tab, setTab] = React.useState('home');
  const [tripFilter, setTripFilter] = React.useState('all');
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState('');
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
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
  const [regConsent, setRegConsent] = React.useState(true);
  const [authSubmitting, setAuthSubmitting] = React.useState(false);
  const [authError, setAuthError] = React.useState('');
  const [editNameOverride, setEditNameOverride] = React.useState(null);
  const [editPhone, setEditPhone] = React.useState('');
  const editName = editNameOverride ?? (currentUser?.fullName || 'Alex Santos');

  const isSignedIn = Boolean(passengerAuthenticated && currentUser && currentUser.role === 'passenger');

  const fareEstimate = dropoff.trim() ? estimateDemoFare(pickup, dropoff) : null;
  const estDistanceKm = React.useMemo(() => {
    const p = findPilotLandmark(pickup);
    const d = findPilotLandmark(dropoff);
    if (p && d) return Math.max(3, Math.abs(p.kmMarker - d.kmMarker) || 3);
    return 8;
  }, [pickup, dropoff]);
  const requiredRangeKm = estDistanceKm + (rangePolicy?.pickupEstimateKm || 2) + (rangePolicy?.chargingAccessKm || 10) + (rangePolicy?.reserveKm || 10);
  const scheduledIso = scheduleMode === 'scheduled' && scheduleDate && scheduleTime
    ? new Date(`${scheduleDate}T${scheduleTime}`).toISOString()
    : null;
  const outsidePilot = /maramag|don carlos|quezon/i.test(`${pickup} ${dropoff}`);

  const [renderBaseMs] = React.useState(() => Date.now());
  const driverCards = React.useMemo(() => {
    const startMs = scheduledIso ? new Date(scheduledIso).getTime() : renderBaseMs;
    const endMs = startMs + Math.max(45, estDistanceKm * 3) * 60000;
    return drivers.map(d => {
      const hasRange = (d.rangeKm || 0) >= requiredRangeKm;
      const isAvailNow = d.online && !['offline', 'maintenance', 'charging'].includes(d.status) && (scheduleMode === 'scheduled' || d.status === 'available');
      const conflict = bookingSchedules.find(sl => {
        if (sl.driverId !== d.id || !['reserved', 'active'].includes(sl.scheduleStatus)) return false;
        const sStart = new Date(sl.scheduledStart).getTime();
        const sEnd = new Date(sl.scheduledEnd).getTime();
        return sStart < endMs && startMs < sEnd;
      });
      const eligible = Boolean(isAvailNow && hasRange && !conflict);
      const reason = !d.online
        ? 'Offline'
        : ['offline', 'maintenance', 'charging'].includes(d.status)
          ? `Unit ${d.status}`
          : scheduleMode === 'now' && d.status !== 'available'
            ? `Currently ${d.status}`
            : !hasRange
              ? `Range ${d.rangeKm}km < ${requiredRangeKm}km`
              : conflict
                ? `Booked (${conflict.bookingId})`
                : 'Available';
      return { ...d, eligible, reason };
    }).sort((a, b) => Number(b.eligible) - Number(a.eligible) || (b.rating || 0) - (a.rating || 0));
  }, [bookingSchedules, drivers, estDistanceKm, renderBaseMs, requiredRangeKm, scheduleMode, scheduledIso]);

  const eligibleDriversCount = driverCards.filter(d => d.eligible).length;
  const effectiveSelectedDriver = driverCards.find(d => d.id === selectedDriverId && d.eligible)
    || driverCards.find(d => d.eligible)
    || null;

  const passengerTrips = bookings.filter(item =>
    currentUser?.role === 'passenger'
      ? (item.passengerUserId === currentUser.id || item.passenger === currentUser.fullName)
      : true,
  );
  const activePassengerTrip = !bookingDismissed
    ? passengerTrips.find(t => ['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(t.status))
      || (passengerTrips[0]?.status === 'completed' && !passengerTrips[0]?.feedback ? passengerTrips[0] : null)
    : null;

  const currentStatus = activePassengerTrip?.status;
  const showTracking = activePassengerTrip && ['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(currentStatus);
  const showReceipt = activePassengerTrip && currentStatus === 'completed';
  const assignedUnit = activePassengerTrip?.unit ? fleet.find(v => v.id === activePassengerTrip.unit) : null;
  const passengerTripIds = new Set(passengerTrips.map(item => item.id));
  const passengerPayments = ledger.filter(item => passengerTripIds.has(item.trip));
  const totalSettledPhp = passengerPayments.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const unreadNotifs = notifications.filter(n => !n.read).length;

  const pickupPin = findPilotLandmark(activePassengerTrip?.pickup || pickup, PILOT_LANDMARKS[0]);
  const dropoffPin = findPilotLandmark(activePassengerTrip?.dropoff || dropoff, PILOT_LANDMARKS[7]);
  const activeTripCount = passengerTrips.filter(t => ['pending', 'accepted', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(t.status)).length;

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('Location unavailable. Select a service stop on the map or below.');
      return;
    }
    setLocationStatus('Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPickup(`Valencia City Plaza (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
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

  function clearPaymentError(field) {
    setPaymentErrors(prev => {
      if (!prev || !prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSelectPaymentMethod(nextMethod) {
    setPayment(nextMethod);
    setPaymentErrors({});
    setSelectedSavedCardId(null);
    if (nextMethod === 'Debit Card' && !['Visa', 'Mastercard', 'BancNet', 'UnionPay', 'JCB'].includes(cardBrand)) {
      setCardBrand('Visa');
    } else if (nextMethod === 'Credit Card' && !['Visa', 'Mastercard', 'JCB', 'American Express', 'UnionPay', 'Discover'].includes(cardBrand)) {
      setCardBrand('Visa');
    } else if (nextMethod === 'GCash' && !gcashAccountName && currentUser?.fullName) {
      setGcashAccountName(currentUser.fullName);
    }
  }

  function handleSelectSavedMethod(item) {
    setSelectedSavedCardId(item.id);
    setPayment(item.cardType);
    setPaymentErrors({});
    if (item.cardType === 'GCash') {
      setGcashNumber(item.gcashPhoneMasked || (item.cardLast4 ? `•••• ${item.cardLast4}` : ''));
      setGcashAccountName(item.cardholderName || currentUser?.fullName || '');
    } else {
      setCardBrand(item.cardBrand || 'Visa');
      setCardNumber('');
      setCardholderName(item.cardholderName || '');
      setCardExpiry(item.cardExpiry || '');
      setCardCvv('');
    }
  }

  function handleClearSavedMethod(resetFields = false) {
    setSelectedSavedCardId(null);
    if (resetFields) {
      setCardNumber('');
      setCardCvv('');
      setGcashNumber('');
      setPaymentErrors({});
    }
  }

  async function handleSavePaymentMethod() {
    if (isCardPaymentMethod(payment)) {
      const check = validateCardPayment({
        cardBrand,
        cardNumber,
        cardholderName,
        cardExpiry,
        cardCvv,
        usingSavedCard: false,
      });
      if (!check.valid) {
        setPaymentErrors(check.errors);
        pushToast('Please complete all required card fields.', 'error');
        return false;
      }
      setSavingCard(true);
      try {
        const saved = await saveCard({
          cardType: payment,
          cardBrand: check.detectedBrand || cardBrand,
          cardLast4: check.digits.slice(-4),
          cardholderName: cardholderName.trim(),
          cardExpiry: cardExpiry.trim(),
          label: `${check.detectedBrand || cardBrand} •••• ${check.digits.slice(-4)}`,
          isDefault: true,
        });
        if (saved) {
          setSelectedSavedCardId(saved.id);
          return true;
        }
      } finally {
        setSavingCard(false);
      }
      return false;
    }

    if (payment === 'GCash') {
      const check = validateGcashPayment({
        gcashNumber,
        gcashAccountName,
        gcashEmail,
        usingSavedGcash: false,
      });
      if (!check.valid) {
        setPaymentErrors(check.errors);
        pushToast('Please enter a valid GCash mobile number and account name.', 'error');
        return false;
      }
      setSavingCard(true);
      try {
        const saved = await saveCard({
          cardType: 'GCash',
          cardBrand: 'GCash',
          gcashNumber: check.normalizedNumber,
          accountName: gcashAccountName.trim(),
          isDefault: true,
        });
        if (saved) {
          setSelectedSavedCardId(saved.id);
          return true;
        }
      } finally {
        setSavingCard(false);
      }
      return false;
    }
    return true;
  }

  async function submit(e) {
    e.preventDefault();
    if (!pickup.trim()) { pushToast('Please enter a pickup location.', 'error'); return; }
    if (!dropoff.trim()) { pushToast('Please enter a drop-off location.', 'error'); return; }
    if (pickup.trim().toLowerCase() === dropoff.trim().toLowerCase()) {
      pushToast('Pickup and drop-off must be different locations.', 'error');
      return;
    }
    if (!effectiveSelectedDriver) {
      pushToast('Please choose an available & eligible driver.', 'error');
      return;
    }

    const activeSaved = (savedCards || []).find(c => c.id === selectedSavedCardId) || null;
    let resolvedLast4 = activeSaved?.cardLast4 || null;
    let resolvedBrand = activeSaved?.cardBrand || cardBrand;
    let resolvedHolder = activeSaved?.cardholderName || cardholderName.trim() || null;
    let resolvedExpiry = activeSaved?.cardExpiry || cardExpiry.trim() || null;
    let resolvedGcashNumber = activeSaved?.gcashPhoneMasked || null;
    let resolvedGcashName = activeSaved?.cardholderName || gcashAccountName.trim() || null;

    if (isCardPaymentMethod(payment)) {
      const check = validateCardPayment({
        cardBrand,
        cardNumber,
        cardholderName,
        cardExpiry,
        cardCvv,
        usingSavedCard: Boolean(activeSaved && isCardPaymentMethod(activeSaved.cardType)),
      });
      if (!check.valid) {
        setPaymentErrors(check.errors);
        pushToast('Complete required card details before confirming.', 'error');
        return;
      }
      if (check.digits.length >= 4) {
        resolvedLast4 = check.digits.slice(-4);
        resolvedBrand = check.detectedBrand || cardBrand;
      }
    } else if (payment === 'GCash') {
      const check = validateGcashPayment({
        gcashNumber,
        gcashAccountName,
        gcashEmail,
        usingSavedGcash: Boolean(activeSaved && activeSaved.cardType === 'GCash'),
      });
      if (!check.valid) {
        setPaymentErrors(check.errors);
        pushToast('Complete required GCash details before confirming.', 'error');
        return;
      }
      if (check.normalizedNumber) {
        resolvedGcashNumber = check.normalizedNumber;
        resolvedLast4 = check.normalizedNumber.slice(-4);
      }
    }

    setBookingDismissed(false);
    const created = await createBooking({
      pickup: pickup.trim(),
      dropoff: dropoff.trim(),
      payment,
      cardBrand: isCardPaymentMethod(payment) ? resolvedBrand : (payment === 'GCash' ? 'GCash' : null),
      cardLast4: isCardPaymentMethod(payment) || payment === 'GCash' ? resolvedLast4 : null,
      cardholderName: isCardPaymentMethod(payment) ? resolvedHolder : null,
      cardExpiry: isCardPaymentMethod(payment) ? resolvedExpiry : null,
      gcashNumber: payment === 'GCash' ? resolvedGcashNumber : null,
      gcashAccountName: payment === 'GCash' ? resolvedGcashName : null,
      discountNote,
      selectedDriverId: effectiveSelectedDriver.id,
      scheduledAt: scheduledIso,
      passenger: currentUser?.fullName || 'Alex Santos',
    });
    if (created) {
      setCardCvv('');
      setPaymentErrors({});
    }
  }

  async function handleSendRating() {
    if (!activePassengerTrip || !rating) return;
    await submitFeedback(activePassengerTrip.id, rating, comment);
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
    setCardNumber('');
    setCardholderName('');
    setCardExpiry('');
    setCardCvv('');
    setGcashNumber('');
    setGcashAccountName('');
    setGcashEmail('');
    setSelectedSavedCardId(null);
    setPaymentErrors({});
    setEditNameOverride(null);
    setAuthError('');
    setAuthMode('login');
    setTab('home');
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    await updateProfile({ fullName: editName, phone: editPhone, ra10173Consent: true });
    setEditNameOverride(null);
  }

  if (!isSignedIn) {
    return (
      <UserLayout
        fullName={currentUser?.fullName}
        unreadNotifs={0}
        activeTripCount={0}
        activeTab="home"
        onTabChange={setTab}
        onOpenNotifications={() => {}}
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
        unreadNotifs={unreadNotifs}
        activeTripCount={activeTripCount}
        activeTab={tab}
        onTabChange={setTab}
        onOpenNotifications={() => { setNotifOpen(true); markAllNotificationsRead(); }}
        isAuthenticated
      >
        {tab === 'home' && (
          <UserHomePage
            firstName={(currentUser?.fullName || 'Alex').split(' ')[0]}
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
              eligibleDriversCount,
              effectiveSelectedDriver,
              onSelectDriver: setSelectedDriverId,
              fleet,
              estDistanceKm,
              fareEstimate,
              outsidePilot,
              payment,
              setPayment: handleSelectPaymentMethod,
              cardBrand,
              setCardBrand,
              cardNumber,
              setCardNumber,
              cardholderName,
              setCardholderName,
              cardExpiry,
              setCardExpiry,
              cardCvv,
              setCardCvv,
              gcashNumber,
              setGcashNumber,
              gcashAccountName,
              setGcashAccountName,
              gcashEmail,
              setGcashEmail,
              savedCards,
              selectedSavedCardId,
              onSelectSavedCard: handleSelectSavedMethod,
              onClearSavedCard: handleClearSavedMethod,
              onSaveMethod: handleSavePaymentMethod,
              savingMethod: savingCard,
              paymentErrors,
              clearPaymentError,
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
              onCancelBooking: cancelBooking,
            }}
            receiptProps={{
              rating,
              setRating,
              comment,
              setComment,
              onSubmitRating: handleSendRating,
              onBookAnother: () => {
                setBookingDismissed(true);
                setActiveTripId(null);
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
              setActiveTripId(id);
              setTab('home');
            }}
            onCancelBooking={cancelBooking}
            onBookRide={() => setTab('home')}
          />
        )}

        {tab === 'payments' && (
          <UserPaymentsPage
            passengerPayments={passengerPayments}
            totalSettledPhp={totalSettledPhp}
            preferredPayment={payment}
            setPreferredPayment={handleSelectPaymentMethod}
            cardBrand={cardBrand}
            setCardBrand={setCardBrand}
            cardNumber={cardNumber}
            setCardNumber={setCardNumber}
            cardholderName={cardholderName}
            setCardholderName={setCardholderName}
            cardExpiry={cardExpiry}
            setCardExpiry={setCardExpiry}
            cardCvv={cardCvv}
            setCardCvv={setCardCvv}
            gcashNumber={gcashNumber}
            setGcashNumber={setGcashNumber}
            gcashAccountName={gcashAccountName}
            setGcashAccountName={setGcashAccountName}
            gcashEmail={gcashEmail}
            setGcashEmail={setGcashEmail}
            savedCards={savedCards}
            selectedSavedCardId={selectedSavedCardId}
            onSelectSavedCard={handleSelectSavedMethod}
            onClearSavedCard={handleClearSavedMethod}
            onSaveMethod={handleSavePaymentMethod}
            savingMethod={savingCard}
            paymentErrors={paymentErrors}
            clearPaymentError={clearPaymentError}
            onDeleteSavedCard={deleteSavedCard}
            onOpenQrModal={() => setQrModalOpen(true)}
            onUseForBooking={() => setTab('home')}
          />
        )}

        {tab === 'account' && (
          <UserAccountPage
            currentUser={currentUser}
            passengerTrips={passengerTrips}
            serviceAreas={serviceAreas}
            governance={governance}
            authMode={authMode}
            setAuthMode={setAuthMode}
            editName={editName}
            setEditName={setEditNameOverride}
            editPhone={editPhone}
            setEditPhone={setEditPhone}
            onSaveProfile={handleProfileSave}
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
            regConsent={regConsent}
            setRegConsent={setRegConsent}
            onRegister={handlePassengerRegister}
            onLogout={handlePassengerLogout}
          />
        )}
      </UserLayout>

      <UserModals
        qrModalOpen={qrModalOpen}
        setQrModalOpen={setQrModalOpen}
        notifOpen={notifOpen}
        setNotifOpen={setNotifOpen}
        safetyModalOpen={safetyModalOpen}
        setSafetyModalOpen={setSafetyModalOpen}
        activeTrip={activePassengerTrip}
        notifications={notifications}
      />
    </>
  );
}
