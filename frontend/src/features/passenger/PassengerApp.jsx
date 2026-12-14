import React from 'react';
import {
  Banknote, Bell, CalendarClock, Check, CheckCircle2, ChevronRight, Clock, CreditCard, Home,
  LocateFixed, LogIn, MapPin, QrCode, Route, Shield, Sparkles, Star, User, UserPlus, Wallet, XCircle,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, SwapRouteButton, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import MobileShell from '@/components/mobile/MobileShell.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input, Textarea } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, estimateDemoFare, peso, PILOT_LANDMARKS } from '@/lib/utils.js';

const passengerTabs = [
  { id: 'home', icon: Home, label: 'Home', permission: 'rides.read.own' },
  { id: 'trips', icon: Clock, label: 'Trips', permission: 'rides.read.own' },
  { id: 'payments', icon: CreditCard, label: 'Payments', permission: 'payments.read.own' },
  { id: 'account', icon: User, label: 'Account', permission: 'profile.manage.own' },
];

const TRIP_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver-en-route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in-progress', label: 'Trip' },
  { key: 'completed', label: 'Done' },
];

const RATING_LABELS = {
  1: 'Needs improvement',
  2: 'Fair',
  3: 'Good ride',
  4: 'Great service',
  5: 'Excellent EV ride!',
};

function defaultScheduleDateTime() {
  const d = new Date(Date.now() + 2 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:00`,
  };
}

/**
 * Passenger / Client Mobile App featuring guided route selection, preferred
 * driver picking, Ride Now / Schedule Date-Time booking, live tracking, and receipts.
 */
export default function PassengerApp() {
  const {
    currentUser, bookings, drivers, bookingSchedules, rangePolicy, fleet, serviceAreas, governance, notifications, ledger,
    createBooking, selectBookingDriver, cancelBooking, submitFeedback, setActiveTripId, loginWithCredentials,
    registerPassenger, updateProfile, markAllNotificationsRead, pushToast,
  } = useApp();

  const role = currentUser?.role || 'passenger';
  const canCreateRide = hasPermission(role, 'rides.create.own') || hasPermission('user', 'rides.create.own');
  const visibleTabs = passengerTabs.filter(item => hasPermission('user', item.permission));

  const [defaults] = React.useState(() => defaultScheduleDateTime());
  const [pickup, setPickup] = React.useState('Valencia City Plaza');
  const [dropoff, setDropoff] = React.useState('Malaybalay Public Market');
  const [pinTarget, setPinTarget] = React.useState('dropoff');
  const [scheduleMode, setScheduleMode] = React.useState('now');
  const [scheduleDate, setScheduleDate] = React.useState(defaults.date);
  const [scheduleTime, setScheduleTime] = React.useState(defaults.time);
  const [selectedDriverId, setSelectedDriverId] = React.useState('DRV-01');
  const [payment, setPayment] = React.useState('Cash');
  const [discountNote, setDiscountNote] = React.useState('None');
  const [locationStatus, setLocationStatus] = React.useState('');
  const [tab, setTab] = React.useState('home');
  const [tripFilter, setTripFilter] = React.useState('all');
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState('');
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [bookingDismissed, setBookingDismissed] = React.useState(false);

  const [authMode, setAuthMode] = React.useState('profile');
  const [loginEmail, setLoginEmail] = React.useState('alex.santos@passenger.ph');
  const [loginPass, setLoginPass] = React.useState('buktramco2026');
  const [regName, setRegName] = React.useState('');
  const [regEmail, setRegEmail] = React.useState('');
  const [regPhone, setRegPhone] = React.useState('');
  const [regPass, setRegPass] = React.useState('');
  const [regConsent, setRegConsent] = React.useState(true);
  const [editName, setEditName] = React.useState(currentUser?.fullName || 'Alex Santos');
  const [editPhone, setEditPhone] = React.useState('');

  const fareEstimate = dropoff.trim() ? estimateDemoFare(pickup, dropoff) : null;
  const estDistanceKm = React.useMemo(() => {
    const p = PILOT_LANDMARKS.find(l => pickup.toLowerCase().includes(l.name.toLowerCase()));
    const d = PILOT_LANDMARKS.find(l => dropoff.toLowerCase().includes(l.name.toLowerCase()));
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

  const pickupPin = PILOT_LANDMARKS.find(l => (activePassengerTrip?.pickup || pickup).toLowerCase().includes(l.name.toLowerCase())) || PILOT_LANDMARKS[0];
  const dropoffPin = PILOT_LANDMARKS.find(l => (activePassengerTrip?.dropoff || dropoff).toLowerCase().includes(l.name.toLowerCase())) || PILOT_LANDMARKS[7];

  const activeTripCount = passengerTrips.filter(t => ['pending', 'accepted', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(t.status)).length;
  const filteredTrips = passengerTrips.filter(item => {
    if (tripFilter === 'active') return ['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status);
    if (tripFilter === 'completed') return item.status === 'completed';
    return true;
  });

  const navTabs = visibleTabs.map(t => ({
    ...t,
    badge: t.id === 'trips' ? activeTripCount : 0,
  }));

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('Location unavailable. Select a pilot landmark on the map or below.');
      return;
    }
    setLocationStatus('Requesting browser GPS permission...');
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
    setBookingDismissed(false);
    await createBooking({
      pickup: pickup.trim(),
      dropoff: dropoff.trim(),
      payment,
      discountNote,
      selectedDriverId: effectiveSelectedDriver.id,
      scheduledAt: scheduledIso,
      passenger: currentUser?.fullName || 'Alex Santos',
    });
  }

  async function handleSendRating() {
    if (!activePassengerTrip || !rating) return;
    await submitFeedback(activePassengerTrip.id, rating, comment);
  }

  async function handlePassengerLogin(e) {
    e.preventDefault();
    try {
      await loginWithCredentials(loginEmail, loginPass, false);
      setAuthMode('profile');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  async function handlePassengerRegister(e) {
    e.preventDefault();
    try {
      await registerPassenger({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPass,
        ra10173Consent: regConsent,
      });
      setAuthMode('profile');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    await updateProfile({ fullName: editName, phone: editPhone, ra10173Consent: true });
  }

  const trackingHeadline = {
    pending: 'Waiting for driver response...',
    accepted: 'Driver accepted your request',
    confirmed: 'Booking & schedule confirmed!',
    declined: 'Driver declined request',
    'driver-en-route': 'Driver is en route to pickup',
    arrived: 'Driver has arrived at pickup',
    'in-progress': 'Trip currently in progress',
  }[currentStatus] || 'Booking update';

  const headerActions = (
    <>
      <button
        type="button"
        aria-label="Passenger notifications"
        onClick={() => { setNotifOpen(true); markAllNotificationsRead(); }}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-emerald-950/10 bg-[#f5f8f7] text-[#184a3a] transition hover:bg-[#e6f3ec] cursor-pointer"
      >
        <Bell size={16} />
        {unreadNotifs > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white tabular-nums">
            {unreadNotifs}
          </span>
        )}
      </button>
      <button
        type="button"
        aria-label="Open passenger account"
        onClick={() => setTab('account')}
        className="rounded-full transition hover:scale-105 cursor-pointer"
      >
        <InitialsAvatar
          name={currentUser?.fullName || 'Alex Santos'}
          color="#184a3a"
          size="sm"
          online
        />
      </button>
    </>
  );

  return (
    <>
      <MobileShell
        brandSubtitle="PASSENGER · EV TAXI"
        headerRight={headerActions}
        tabs={navTabs}
        activeTab={tab}
        onTabChange={setTab}
      >
        {tab === 'home' && (
          <div className="space-y-3.5">
            {/* Greeting & Live Corridor Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f3ec] px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-[0.12em] text-[#144736]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  VALENCIA ↔ MALAYBALAY
                </div>
                <h2 className="mt-1.5 text-[23px] font-extrabold leading-tight tracking-tight text-[#102924]">
                  Hello, <span className="text-[#1b6d50]">{(currentUser?.fullName || 'Alex').split(' ')[0]}</span>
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
              <form onSubmit={submit} className="space-y-3">
                {/* Interactive Corridor Map */}
                <CorridorMap
                  interactive
                  pickupName={pickup}
                  dropoffName={dropoff}
                  pickupPin={pickupPin}
                  dropoffPin={dropoffPin}
                  pinTarget={pinTarget}
                  onPinTargetChange={setPinTarget}
                  onLandmarkClick={handleLandmarkPinClick}
                  onUseGps={useCurrentLocation}
                  landmarks={PILOT_LANDMARKS}
                  nearbyUnits={fleet.filter(u => u.status === 'available')}
                  distanceKm={estDistanceKm}
                  heightClass="h-[158px]"
                />

                {/* Route Picker Card ("Where to?") */}
                <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-extrabold tracking-tight text-[#12332c]">Your Route</span>
                    <span className="text-[10px] font-semibold text-[#6b8b82]">Tap pin or choose landmark</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1 rounded-xl border border-[#dfeae5] bg-[#f8fbfa]">
                      <label className="flex items-center gap-2.5 px-3 py-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                          <LocateFixed size={13} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-[#6e8d84]">Pickup</div>
                          <input
                            list="buktramco-pilot-landmarks"
                            value={pickup}
                            onFocus={() => setPinTarget('pickup')}
                            onChange={e => setPickup(e.target.value)}
                            className="w-full bg-transparent text-xs font-bold text-[#14352e] outline-none"
                          />
                        </div>
                      </label>
                      <div className="mx-3 border-t border-[#e4eeea]" />
                      <label className="flex items-center gap-2.5 px-3 py-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <MapPin size={13} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-[#6e8d84]">Destination</div>
                          <input
                            list="buktramco-pilot-landmarks"
                            value={dropoff}
                            onFocus={() => setPinTarget('dropoff')}
                            onChange={e => setDropoff(e.target.value)}
                            placeholder="Where are you going?"
                            className="w-full bg-transparent text-xs font-bold text-[#14352e] outline-none placeholder:font-medium placeholder:text-[#98afa9]"
                          />
                        </div>
                      </label>
                    </div>
                    <SwapRouteButton onClick={swapRouteEndpoints} />
                  </div>

                  {/* Quick-tap Landmark Chips */}
                  <div className="mobile-scroll mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
                    {PILOT_LANDMARKS.slice(0, 6).map(lm => {
                      const active = (pinTarget === 'pickup' ? pickup : dropoff).toLowerCase().includes(lm.name.toLowerCase());
                      return (
                        <button
                          type="button"
                          key={lm.name}
                          onClick={() => handleLandmarkPinClick(lm.name)}
                          className={cn(
                            'shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition cursor-pointer',
                            active
                              ? 'border-[#184a3a] bg-[#184a3a] text-white'
                              : 'border-[#dce8e3] bg-[#f7faf9] text-[#456a60] hover:bg-[#eaf4ef]',
                          )}
                        >
                          {lm.name}
                        </button>
                      );
                    })}
                  </div>

                  {locationStatus && (
                    <p className="mt-2 rounded-lg bg-[#eef6f2] px-2.5 py-1 text-[10px] font-medium text-[#3b6659]">
                      {locationStatus}
                    </p>
                  )}
                  <datalist id="buktramco-pilot-landmarks">
                    {PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}
                  </datalist>
                </div>

                {/* Ride Timing / Schedule Card */}
                <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#12332c]">
                      <CalendarClock size={14} className="text-[#184a3a]" />
                      <span>Schedule a Ride</span>
                    </div>
                    <div className="inline-flex rounded-xl bg-[#f1f6f4] p-0.5">
                      {[
                        { id: 'now', label: 'Ride Now' },
                        { id: 'scheduled', label: 'Schedule' },
                      ].map(opt => (
                        <button
                          type="button"
                          key={opt.id}
                          onClick={() => setScheduleMode(opt.id)}
                          className={cn(
                            'rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition cursor-pointer',
                            scheduleMode === opt.id
                              ? 'bg-[#184a3a] text-white shadow-xs'
                              : 'text-[#55756c] hover:text-[#184a3a]',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {scheduleMode === 'scheduled' && (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-2.5">
                      <div>
                        <Label className="text-[10px] font-bold text-[#527369]">Preferred Date</Label>
                        <Input
                          type="date"
                          value={scheduleDate}
                          onChange={e => setScheduleDate(e.target.value)}
                          className="mt-1 h-8.5 rounded-lg text-xs"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-[10px] font-bold text-[#527369]">Preferred Time</Label>
                        <Input
                          type="time"
                          value={scheduleTime}
                          onChange={e => setScheduleTime(e.target.value)}
                          className="mt-1 h-8.5 rounded-lg text-xs"
                          required
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Choose Your Driver Section */}
                <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-extrabold text-[#12332c]">Choose Your Driver</div>
                      <div className="text-[10px] text-[#6d8c83]">Request goes straight to selected EV cab</div>
                    </div>
                    <Badge variant="success" className="text-[10px] tabular-nums">
                      {eligibleDriversCount} available
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    {driverCards.map(drv => {
                      const selected = effectiveSelectedDriver?.id === drv.id;
                      return (
                        <button
                          type="button"
                          key={drv.id}
                          disabled={!drv.eligible}
                          onClick={() => setSelectedDriverId(drv.id)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-55',
                            selected
                              ? 'border-[#184a3a] bg-[#eff8f4] ring-1 ring-[#184a3a]'
                              : 'border-[#e4eeea] bg-[#fcfefd] hover:border-[#bfd6cd] hover:bg-[#f6fbf9]',
                          )}
                        >
                          <InitialsAvatar
                            name={drv.name}
                            color={drv.avatarColor || '#184a3a'}
                            size="md"
                            online={Boolean(drv.online && drv.eligible)}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[12.5px] font-extrabold text-[#12332c]">{drv.name}</span>
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200/70 tabular-nums">
                                ★ {Number(drv.rating || 4.9).toFixed(1)}
                              </span>
                              {drv.eligible && (
                                <span className="rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[8.5px] font-extrabold tracking-wide text-emerald-900">
                                  {drv.badgeLabel || 'VERIFIED'}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#5c7c73]">
                              <span className="font-semibold text-[#2a5046]">{drv.vehicleModel}</span>
                              <span>·</span>
                              <span className="font-bold text-[#14382f]">{drv.plate}</span>
                              <span>·</span>
                              <span className="rounded bg-[#edf5f2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#2f5d50] tabular-nums">
                                {drv.battery}% EV
                              </span>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            {drv.eligible ? (
                              <>
                                <span className="text-[11px] font-extrabold text-emerald-700 tabular-nums">
                                  {scheduleMode === 'scheduled' ? 'Ready' : `~${Math.max(3, (drv.name.length % 5) + 2)} min`}
                                </span>
                                <span
                                  className={cn(
                                    'flex h-5 w-5 items-center justify-center rounded-full border transition',
                                    selected
                                      ? 'border-[#184a3a] bg-[#184a3a] text-white'
                                      : 'border-[#c5dad2] bg-white',
                                  )}
                                >
                                  {selected && <Check size={11} strokeWidth={3} />}
                                </span>
                              </>
                            ) : (
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[9.5px] font-bold text-rose-700 ring-1 ring-rose-200/80">
                                {drv.reason}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {outsidePilot && (
                  <Alert variant="warning" className="rounded-2xl px-3.5 py-2.5 text-xs">
                    <AlertDescription className="text-[11px]">
                      Proposed Phase II area: subject to confirmed LTFRB Region X operating authority.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Fare Summary, Payment Method & Discount */}
                <div className="space-y-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                  <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-[#eff8f4] to-[#f7fbf9] px-3.5 py-2.5">
                    <div>
                      <div className="text-[11px] font-bold text-[#19453a]">
                        Estimated Meter Fare · <span className="tabular-nums">{estDistanceKm} km</span>
                      </div>
                      <div className="text-[9.5px] text-[#6d8c83]">Follows LTFRB authorized meter rate</div>
                    </div>
                    <div className="text-xl font-extrabold text-[#144736] tabular-nums">
                      {fareEstimate === null ? '—' : peso(fareEstimate)}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#628279]">Payment Method</span>
                      {payment === 'QR Ph' && (
                        <button
                          type="button"
                          onClick={() => setQrModalOpen(true)}
                          className="text-[10.5px] font-bold text-[#184a3a] underline-offset-2 hover:underline cursor-pointer"
                        >
                          Preview QR guide
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {['Cash', 'QR Ph'].map(p => (
                        <button
                          type="button"
                          key={p}
                          onClick={() => setPayment(p)}
                          className={cn(
                            'flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer',
                            payment === p
                              ? 'border-[#184a3a] bg-[#eff8f4] text-[#144736] ring-1 ring-[#184a3a]'
                              : 'border-[#e3ece8] bg-white text-[#5c7c73] hover:bg-[#f7faf9]',
                          )}
                        >
                          {p === 'Cash' ? <Banknote size={15} /> : <QrCode size={15} />}
                          <span>{p}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="passenger-discount-note" className="text-[10.5px] font-bold uppercase tracking-wider text-[#628279]">
                      Fare Discount Category
                    </Label>
                    <select
                      id="passenger-discount-note"
                      aria-label="Discount note"
                      value={discountNote}
                      onChange={e => setDiscountNote(e.target.value)}
                      className="mt-1 h-9.5 w-full rounded-xl border border-[#dfeae5] bg-[#f8fbfa] px-3 text-xs font-semibold text-[#184037] outline-none focus:border-[#184a3a]"
                    >
                      <option value="None">Standard fare (no discount requested)</option>
                      <option value="Senior Citizen (ID on board)">Senior Citizen (ID verified on board)</option>
                      <option value="PWD (ID on board)">PWD (ID verified on board)</option>
                      <option value="Student (ID on board)">Student (ID verified on board)</option>
                    </select>
                  </div>
                </div>

                {/* Primary Booking CTA */}
                <Button
                  type="submit"
                  size="lg"
                  disabled={!effectiveSelectedDriver}
                  className="h-12 w-full rounded-2xl bg-gradient-to-r from-[#195340] to-[#123d2f] text-[14px] font-extrabold shadow-md shadow-emerald-950/15 hover:from-[#154837] hover:to-[#0f3327]"
                >
                  <span>
                    Confirm Booking Request
                    {fareEstimate !== null ? ` · ${peso(fareEstimate)}` : ''}
                  </span>
                  <ChevronRight size={18} />
                </Button>
              </form>
            )}

            {/* Active Booking Live Tracking */}
            {showTracking && (
              <div className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(15,42,42,0.08)]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-[#6a8980]">
                      <span>BOOKING {activePassengerTrip.id}</span>
                      {activePassengerTrip.isScheduled && <span>· SCHEDULED</span>}
                    </div>
                    <h3 className="mt-0.5 text-[16px] font-extrabold text-[#12332c]">{trackingHeadline}</h3>
                  </div>
                  <StatusBadge status={currentStatus} className="shrink-0 px-2.5 py-1 text-[10px] font-bold" />
                </div>

                {activePassengerTrip.isScheduled && activePassengerTrip.scheduledAtIso && (
                  <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-[11.5px] font-bold text-indigo-900">
                    <CalendarClock size={14} className="shrink-0 text-indigo-600" />
                    <span>Scheduled: {new Date(activePassengerTrip.scheduledAtIso).toLocaleString('en-PH')}</span>
                  </div>
                )}

                {currentStatus === 'declined' && (
                  <Alert variant="destructive" className="rounded-xl p-3">
                    <AlertDescription className="text-xs">
                      <strong>{activePassengerTrip.driver || 'Driver'}</strong> declined this request ({activePassengerTrip.note}). Choose another available EV driver below:
                      <div className="mt-2.5 space-y-1.5">
                        {driverCards.filter(d => d.eligible).slice(0, 3).map(alt => (
                          <Button
                            key={alt.id}
                            size="sm"
                            variant="outline"
                            onClick={() => selectBookingDriver(activePassengerTrip.id, alt.id)}
                            className="w-full justify-between rounded-xl bg-white text-xs text-[#183a35]"
                          >
                            <span className="truncate">{alt.name} · {alt.vehicleModel} ({alt.plate})</span>
                            <span className="ml-2 shrink-0 font-extrabold text-emerald-700">Select</span>
                          </Button>
                        ))}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <CorridorMap
                  interactive={false}
                  pickupPin={pickupPin}
                  dropoffPin={dropoffPin}
                  assignedUnit={assignedUnit}
                  distanceKm={activePassengerTrip.distanceKm}
                  overlayBanner={assignedUnit ? `${assignedUnit.id} · ${assignedUnit.plate} live` : trackingHeadline}
                  heightClass="h-[138px]"
                />

                <TripStepper
                  steps={TRIP_STEPS}
                  currentKey={currentStatus === 'accepted' ? 'confirmed' : currentStatus}
                />

                <RouteTimeline pickup={activePassengerTrip.pickup} dropoff={activePassengerTrip.dropoff} compact />

                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <InitialsAvatar
                      name={activePassengerTrip.driver || 'EV'}
                      color="#184a3a"
                      size="sm"
                      online={currentStatus !== 'declined'}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-[#12332c]">
                        {activePassengerTrip.driver || 'Unassigned'}
                      </div>
                      <div className="truncate text-[10.5px] text-[#608077]">
                        {activePassengerTrip.unit || 'EV'} {activePassengerTrip.vehicleModel ? `· ${activePassengerTrip.vehicleModel}` : ''} {activePassengerTrip.vehiclePlate ? `· ${activePassengerTrip.vehiclePlate}` : ''}
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px] font-bold">
                    {activePassengerTrip.driverResponse || 'pending'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#e3ece8] px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-[#608077]">Estimated fare ({activePassengerTrip.payment})</span>
                  <span className="text-base font-extrabold text-[#144736] tabular-nums">{peso(activePassengerTrip.fare)}</span>
                </div>

                <div className="flex gap-2">
                  {activePassengerTrip.payment === 'QR Ph' && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setQrModalOpen(true)} className="h-9 flex-1 rounded-xl text-xs">
                      <QrCode size={14} /> QR Ph Guide
                    </Button>
                  )}
                  {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route'].includes(currentStatus) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => cancelBooking(activePassengerTrip.id, 'Cancelled by passenger')}
                      className="h-9 flex-1 rounded-xl border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle size={14} /> Cancel booking
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Trip Completed Receipt & Rating */}
            {showReceipt && (
              <div className="space-y-3.5 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(15,42,42,0.08)]">
                <div className="flex flex-col items-center rounded-xl bg-gradient-to-b from-[#eff8f4] to-white py-4 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-900/20">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="mt-2.5 text-lg font-extrabold text-[#12332c]">Trip Completed</h3>
                  <p className="text-[11px] text-[#608077]">Thank you for riding zero-emission with BUKTRAMCO.</p>
                  <div className="mt-2 text-2xl font-extrabold text-[#144736] tabular-nums">
                    {peso(activePassengerTrip.fare)}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-dashed border-[#cfe0d9] bg-[#f8fbfa] p-3.5 text-xs">
                  <ReceiptRow label="Trip ID" value={activePassengerTrip.id} />
                  <ReceiptRow label="Route" value={`${activePassengerTrip.pickup} → ${activePassengerTrip.dropoff}`} />
                  <ReceiptRow label="Driver / EV" value={`${activePassengerTrip.driver || '-'} · ${activePassengerTrip.unit || '-'}`} />
                  <ReceiptRow label="Payment" value={activePassengerTrip.payment} />
                  {activePassengerTrip.discount > 0 && (
                    <>
                      <ReceiptRow label="Meter fare" value={peso(activePassengerTrip.meterFare)} />
                      <ReceiptRow label={`Discount (${activePassengerTrip.discountReason || 'Authorized'})`} value={`−${peso(activePassengerTrip.discount)}`} />
                    </>
                  )}
                  <div className="flex justify-between border-t border-dashed border-[#cfe0d9] pt-2 text-sm font-extrabold text-[#12332c]">
                    <span>Total Paid</span>
                    <span className="tabular-nums">{peso(activePassengerTrip.fare)}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#e3ece8] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#12332c]">Rate Your Ride</span>
                    <span className="text-[10.5px] font-semibold text-amber-700">
                      {RATING_LABELS[activePassengerTrip.feedback?.rating ?? rating] || 'Tap stars to rate'}
                    </span>
                  </div>
                  <div role="radiogroup" aria-label="Rate your ride" className="mt-2 flex gap-1.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map(i => (
                      <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-label={`${i} star${i === 1 ? '' : 's'}`}
                        aria-checked={rating === i}
                        onClick={() => setRating(i)}
                        className="rounded-lg p-1 transition hover:scale-110 hover:bg-amber-50 cursor-pointer"
                      >
                        <Star
                          size={22}
                          fill={(activePassengerTrip.feedback?.rating ?? rating) >= i ? 'currentColor' : 'none'}
                          className={(activePassengerTrip.feedback?.rating ?? rating) >= i ? '' : 'text-[#d3ddd7]'}
                        />
                      </button>
                    ))}
                  </div>
                  {!activePassengerTrip.feedback ? (
                    <div className="mt-2.5 space-y-2">
                      <Textarea
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        placeholder="Share feedback on comfort, cleanliness, or driver courtesy..."
                        className="min-h-[56px] rounded-xl text-xs"
                      />
                      <Button type="button" size="sm" variant="secondary" disabled={!rating} onClick={handleSendRating} className="w-full rounded-xl text-xs font-bold">
                        Submit Rating & Feedback
                      </Button>
                    </div>
                  ) : (
                    <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800">
                      Saved {activePassengerTrip.feedback.rating}/5 {activePassengerTrip.feedback.comment ? `— “${activePassengerTrip.feedback.comment}”` : ''}
                    </p>
                  )}
                </div>

                <Button
                  variant="outline"
                  onClick={() => { setBookingDismissed(true); setActiveTripId(null); setRating(0); setComment(''); }}
                  className="h-10 w-full rounded-xl text-xs font-bold"
                >
                  Book Another EV Ride
                </Button>
              </div>
            )}

            {/* Quick Navigation Tiles */}
            {!showTracking && !showReceipt && (
              <div className="grid grid-cols-3 gap-2.5 pt-0.5">
                <QuickAction icon={Route} label="My trips" sub={`${passengerTrips.length} total`} onClick={() => setTab('trips')} />
                <QuickAction icon={Wallet} label="Payments" sub={`${passengerPayments.length} receipts`} onClick={() => setTab('payments')} />
                <QuickAction icon={Shield} label="Account" sub="Profile & ID" onClick={() => setTab('account')} />
              </div>
            )}
          </div>
        )}

        {tab === 'trips' && (
          <section className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">YOUR RIDES</div>
                <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Trips & Scheduled</h2>
              </div>
              <span className="rounded-full bg-[#e3f3ec] px-2.5 py-0.5 text-[10px] font-bold text-[#144736] tabular-nums">
                {passengerTrips.length} rides
              </span>
            </div>

            <div className="flex gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: `Active (${activeTripCount})` },
                { id: 'completed', label: 'Completed' },
              ].map(f => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setTripFilter(f.id)}
                  className={cn(
                    'rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer',
                    tripFilter === f.id
                      ? 'bg-[#184a3a] text-white shadow-xs'
                      : 'border border-[#dce8e3] bg-white text-[#55756c] hover:bg-[#f0f7f4]',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredTrips.length ? filteredTrips.map(item => (
                <article key={item.id} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <InitialsAvatar name={item.driver || 'EV'} color="#184a3a" size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[#12332c]">{item.driver || 'Pending driver'}</div>
                        <div className="text-[10px] font-semibold text-[#6b8b82]">
                          {item.id} · {item.unit || 'EV Taxi'}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={item.status} className="shrink-0 px-2.5 py-0.5 text-[9.5px] font-bold" />
                  </div>

                  {item.isScheduled && item.scheduledAtIso && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-[10.5px] font-bold text-indigo-800">
                      <CalendarClock size={12} />
                      <span>Scheduled: {new Date(item.scheduledAtIso).toLocaleString('en-PH')}</span>
                    </div>
                  )}

                  <RouteTimeline pickup={item.pickup} dropoff={item.dropoff} compact />

                  <div className="flex items-center justify-between border-t border-[#edf3f0] pt-2 text-[11px] text-[#6d8c83]">
                    <span>{item.requestedAt} · {item.payment}</span>
                    <strong className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(item.fare)}</strong>
                  </div>

                  {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route', 'arrived', 'in-progress'].includes(item.status) && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => { setBookingDismissed(false); setActiveTripId(item.id); setTab('home'); }}
                        className="h-8 flex-1 rounded-xl text-[11px] font-bold"
                      >
                        Track live
                      </Button>
                      {['pending', 'accepted', 'confirmed', 'declined', 'driver-en-route'].includes(item.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelBooking(item.id, 'Cancelled from trip history')}
                          className="h-8 flex-1 rounded-xl border-rose-200 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  )}
                </article>
              )) : (
                <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-10 text-center">
                  <Route size={24} className="mx-auto text-[#8da8a0]" />
                  <div className="mt-2 text-sm font-bold text-[#244a42]">No trips in this view</div>
                  <p className="mt-0.5 text-xs text-[#708e85]">Book an EV taxi on the Home tab to get started.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {tab === 'payments' && (
          <section className="space-y-3">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">FARES & SETTLEMENT</div>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Payments & Receipts</h2>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#195340] via-[#154535] to-[#0f3328] p-4 text-white shadow-md shadow-emerald-950/15">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/85">Total Settled</div>
                  <div className="mt-1 text-2xl font-extrabold tabular-nums">{peso(totalSettledPhp)}</div>
                  <div className="mt-0.5 text-[11px] text-emerald-100/80">
                    {passengerPayments.length} verified trip transaction{passengerPayments.length === 1 ? '' : 's'}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setQrModalOpen(true)}
                  className="h-8 rounded-xl bg-white/15 px-3 text-[11px] font-bold text-white hover:bg-white/25"
                >
                  <QrCode size={13} /> QR Ph Guide
                </Button>
              </div>
            </div>

            <div className="space-y-2.5">
              {passengerPayments.length ? passengerPayments.map(item => {
                const isQr = String(item.method || '').toLowerCase().includes('qr');
                return (
                  <article key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff8f4] text-[#184a3a]">
                        {isQr ? <QrCode size={18} /> : <Banknote size={18} />}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[#12332c]">{item.trip} · {item.method}</div>
                        <div className="mt-0.5 text-[10.5px] text-[#6d8c83]">{item.id} · {item.time}</div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(item.amount)}</div>
                      <StatusBadge status={item.status} className="mt-1 px-2 py-0 text-[8.5px] font-bold" />
                    </div>
                  </article>
                );
              }) : (
                <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-10 text-center">
                  <CreditCard size={24} className="mx-auto text-[#8da8a0]" />
                  <div className="mt-2 text-sm font-bold text-[#244a42]">No payment receipts yet</div>
                  <p className="mt-0.5 text-xs text-[#708e85]">Receipts appear here after your trip is completed.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {tab === 'account' && (
          <section className="space-y-3">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">ACCOUNT & AUTH</div>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Passenger Account</h2>
            </div>

            {/* Segmented Auth Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-emerald-950/[0.08] bg-white p-1 shadow-xs">
              {[
                { id: 'profile', label: 'Profile', icon: User },
                { id: 'login', label: 'Sign In', icon: LogIn },
                { id: 'register', label: 'Register', icon: UserPlus },
              ].map(m => {
                const Icon = m.icon;
                const active = authMode === m.id;
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setAuthMode(m.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer',
                      active ? 'bg-[#184a3a] text-white shadow-xs' : 'text-[#55756c] hover:bg-[#f0f7f4]',
                    )}
                  >
                    <Icon size={12} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {authMode === 'profile' && (
              <>
                <div className="flex items-center gap-3.5 rounded-2xl bg-gradient-to-br from-[#195340] to-[#103429] p-4 text-white shadow-md shadow-emerald-950/15">
                  <InitialsAvatar name={currentUser?.fullName || 'Alex Santos'} color="#257359" size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-extrabold">{currentUser?.fullName || 'Alex Santos'}</div>
                    <div className="mt-0.5 truncate text-[11px] text-emerald-100/80">
                      {currentUser?.email} · {currentUser?.phoneMasked || '+63 917 *** 9001'}
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold">
                      <Sparkles size={10} /> Verified Pilot Rider
                    </div>
                  </div>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
                  <div className="text-xs font-extrabold text-[#12332c]">Edit Profile Details</div>
                  <div>
                    <Label className="text-[10.5px] font-bold text-[#527369]">Full Name</Label>
                    <Input value={editName} onChange={e => setEditName(e.target.value)} className="mt-1 h-9 text-xs" />
                  </div>
                  <div>
                    <Label className="text-[10.5px] font-bold text-[#527369]">Mobile Number (masked on receipts)</Label>
                    <Input value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="+63 917 000 0000" className="mt-1 h-9 text-xs" />
                  </div>
                  <Button type="submit" size="sm" className="h-9 w-full rounded-xl text-xs font-bold">
                    Save Profile Changes
                  </Button>
                </form>

                <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
                  <div className="font-extrabold text-[#12332c]">Pilot Service Coverage</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {serviceAreas.map(area => (
                      <span key={area.id} className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfeae5] bg-[#f8fbfa] px-2.5 py-1 text-[10.5px] font-semibold text-[#214a40]">
                        {area.municipality}
                        <StatusBadge status={area.authorityStatus} className="px-1.5 py-0 text-[8.5px]" />
                      </span>
                    ))}
                  </div>
                  <p className="mt-2.5 rounded-lg bg-[#f4f8f6] px-2.5 py-1.5 text-[10px] font-medium text-[#5d7b72]">
                    RA 10173 Data Privacy Protected · DPO: {governance.ra10173DpoContact}
                  </p>
                </div>
              </>
            )}

            {authMode === 'login' && (
              <form onSubmit={handlePassengerLogin} className="space-y-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 shadow-xs">
                <div>
                  <div className="text-sm font-extrabold text-[#12332c]">Passenger Sign In</div>
                  <p className="text-[11px] text-[#6d8c83]">Sign in to sync ride requests and receipts.</p>
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Email Address</Label>
                  <Input value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="mt-1 h-9.5 text-xs" required />
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Password</Label>
                  <Input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} className="mt-1 h-9.5 text-xs" required />
                </div>
                <Button type="submit" className="h-10 w-full rounded-xl text-xs font-bold">
                  Sign in as Passenger
                </Button>
              </form>
            )}

            {authMode === 'register' && (
              <form onSubmit={handlePassengerRegister} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 shadow-xs">
                <div>
                  <div className="text-sm font-extrabold text-[#12332c]">Create Passenger Account</div>
                  <p className="text-[11px] text-[#6d8c83]">Register for Bukidnon EV Taxi corridor rides.</p>
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Full Name</Label>
                  <Input value={regName} onChange={e => setRegName(e.target.value)} placeholder="Juan Dela Cruz" className="mt-1 h-9 text-xs" required />
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Email</Label>
                  <Input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="juan@example.ph" className="mt-1 h-9 text-xs" required />
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Mobile Phone</Label>
                  <Input value={regPhone} onChange={e => setRegPhone(e.target.value)} placeholder="09171234567" className="mt-1 h-9 text-xs" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold text-[#527369]">Password</Label>
                  <Input type="password" value={regPass} onChange={e => setRegPass(e.target.value)} className="mt-1 h-9 text-xs" required />
                </div>
                <label className="flex items-start gap-2 rounded-xl bg-[#f4f8f6] p-2.5 text-[10.5px] font-medium text-[#4a6d63] cursor-pointer">
                  <input type="checkbox" checked={regConsent} onChange={e => setRegConsent(e.target.checked)} className="mt-0.5" required />
                  <span>I consent to limited trip data collection under RA 10173.</span>
                </label>
                <Button type="submit" className="h-10 w-full rounded-xl text-xs font-bold">
                  Create Passenger Account
                </Button>
              </form>
            )}
          </section>
        )}
      </MobileShell>

      {/* Compatible QR Ph Modal */}
      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">In-Cab QR Ph Payment Guide</DialogTitle>
            <DialogDescription>
              Scan the authorized BUKTRAMCO cooperative QR Ph standee inside the EV taxi and show the merchant receipt to the driver.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center rounded-2xl border border-[#dfeae5] bg-[#f7fbf9] p-6 text-center">
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-dashed border-[#184a3a] bg-white text-[#184a3a] shadow-xs">
              <QrCode size={84} />
            </div>
            <div className="mt-3 text-sm font-extrabold text-[#12332c]">BUKTRAMCO COOPERATIVE · QR PH</div>
            <p className="mt-1 text-xs text-[#608077]">Final fare follows the authorized meter.</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Passenger Notifications Dialog */}
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Ride & System Notifications</DialogTitle>
            <DialogDescription>Real-time driver acceptance, decline, arrival, and payment alerts</DialogDescription>
          </DialogHeader>
          <div className="mobile-scroll max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {notifications.length ? notifications.map(n => (
              <div key={n.id} className="rounded-xl border border-[#dfeae5] bg-[#f7fbf9] p-3 text-xs">
                <div className="font-semibold text-[#12332c]">{n.text}</div>
                <div className="mt-1 text-[10px] text-[#6d8c83]">{n.time || 'Recent'}</div>
              </div>
            )) : <p className="text-xs text-muted-foreground">No notifications yet.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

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

function ReceiptRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[#6d8c83]">{label}</span>
      <span className="text-right font-semibold text-[#14352e]">{value}</span>
    </div>
  );
}
