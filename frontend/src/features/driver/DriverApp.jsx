import React from 'react';
import {
  AlertTriangle, Banknote, BatteryCharging, CalendarClock, CheckCircle2, LocateFixed, LogIn,
  MessageSquare, Navigation, Phone, PlusCircle, Power, QrCode, UserCheck, Wallet, Wrench, XCircle, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, RouteTimeline, TripStepper } from '@/components/mobile/MobilePrimitives.jsx';
import MobileShell from '@/components/mobile/MobileShell.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, peso, PILOT_LANDMARKS, statusLabel } from '@/lib/utils.js';

const DRIVER_TRIP_STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver-en-route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in-progress', label: 'In Trip' },
  { key: 'completed', label: 'Settle' },
];

/**
 * Driver Mobile App featuring duty availability control, EV telemetry & GPS ping,
 * incoming booking accept/decline cards, active trip stepper, meter settlement,
 * scheduled ride management, earnings/remittance, and charging hub directory.
 */
export default function DriverApp() {
  const {
    currentUser, fleet, drivers, bookings, remittances, chargingStations, chargingSessions,
    switchDriverAccount, loginWithCredentials, acceptTrip, declineTrip, advanceTrip, createStreetHail,
    updateDriverAvailability, updateVehicleTelemetry, startChargingSession, completeChargingSession,
    logDowntime, submitRemittance, pushToast,
  } = useApp();

  const role = currentUser?.role || 'driver';
  const canUpdateTrips = hasPermission(role, 'trips.update.assigned') || hasPermission('driver', 'trips.update.assigned');
  const canUpdateVehicle = hasPermission(role, 'vehicle.status.update.assigned') || hasPermission('driver', 'vehicle.status.update.assigned');
  const canUpdateAvailability = hasPermission(role, 'shift.availability.update.own') || hasPermission('driver', 'shift.availability.update.own');
  const canReadEarnings = hasPermission(role, 'earnings.read.own') || hasPermission('driver', 'earnings.read.own');

  const activeDriver = drivers.find(d => d.id === currentUser?.driverId) || drivers[0] || null;
  const vehicle = fleet.find(u => u.id === activeDriver?.unit) || fleet[0] || null;
  const driverTrips = bookings.filter(b => b.driverId === activeDriver?.id || b.selectedDriverId === activeDriver?.id);

  const pendingRequests = driverTrips.filter(b => b.status === 'pending');
  const activeRide = driverTrips.find(b => ['driver-en-route', 'arrived', 'in-progress'].includes(b.status))
    || driverTrips.find(b => b.status === 'confirmed' && !b.isScheduled)
    || null;
  const scheduledUpcoming = driverTrips.filter(b => b.status === 'confirmed' && b.isScheduled);
  const completedTodayTrips = driverTrips.filter(b => b.status === 'completed');

  const [tab, setTab] = React.useState('home'); // home | schedule | earnings | profile
  const [historyFilter, setHistoryFilter] = React.useState('all');
  const [settlementEdits, setSettlementEdits] = React.useState({});
  const tripId = activeRide?.id || 'none';
  const activeEdits = settlementEdits[tripId] || {};
  const fareInput = activeEdits.fareInput ?? String(activeRide?.fare || 75);
  const discountReason = activeEdits.discountReason ?? 'None';
  const discountInput = activeEdits.discountInput ?? '0';
  const paymentMethod = activeEdits.paymentMethod ?? (activeRide?.payment || 'Cash');
  const qrReceiptRef = activeEdits.qrReceiptRef ?? (activeRide ? `QRPH-${activeRide.id}` : '');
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

  const cashCollectedToday = completedTodayTrips.filter(t => t.payment === 'Cash').reduce((sum, t) => sum + Number(t.fare || 0), 0);
  const qrCollectedToday = completedTodayTrips.filter(t => t.payment === 'QR Ph').reduce((sum, t) => sum + Number(t.fare || 0), 0);
  const shiftTotalPhp = (activeDriver?.earnings || 0) + cashCollectedToday + qrCollectedToday;

  const pickupPin = PILOT_LANDMARKS.find(l => (activeRide?.pickup || '').toLowerCase().includes(l.name.toLowerCase())) || PILOT_LANDMARKS[0];
  const dropoffPin = PILOT_LANDMARKS.find(l => (activeRide?.dropoff || '').toLowerCase().includes(l.name.toLowerCase())) || PILOT_LANDMARKS[7];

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
      qrReceiptRef,
      driverReceiptVerified: qrVerified,
    });
  }

  async function handleDriverLogin(e) {
    e.preventDefault();
    try {
      await loginWithCredentials(drvEmail, drvPass, false);
      setDriverLoginOpen(false);
    } catch (err) {
      pushToast(err.message, 'error');
    }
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

  const navTabs = [
    { id: 'home', icon: Navigation, label: 'Trips', badge: pendingRequests.length },
    { id: 'schedule', icon: CalendarClock, label: 'Schedule', badge: scheduledUpcoming.length },
    { id: 'earnings', icon: Wallet, label: 'Earnings', badge: 0 },
    { id: 'profile', icon: UserCheck, label: 'Profile', badge: 0 },
  ];

  const headerRight = canUpdateAvailability && activeDriver ? (
    <button
      type="button"
      onClick={() => updateDriverAvailability(activeDriver.id, !driverOnline)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95 cursor-pointer',
        driverOnline
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-xs'
          : 'border-slate-200 bg-slate-100 text-slate-600',
      )}
    >
      <span
        className={cn(
          'h-2 w-2 rounded-full',
          driverOnline ? 'animate-pulse bg-emerald-500' : 'bg-slate-400',
        )}
      />
      <Power size={11} />
      <span>{driverOnline ? 'Online' : 'Offline'}</span>
    </button>
  ) : null;

  const netSettlementPhp = Math.max(0, (Number(fareInput) || 0) - (Number(discountInput) || 0));

  return (
    <>
      <MobileShell
        brandSubtitle={`${vehicle?.id || 'EV'} · ${vehicle?.plate || 'TAXI'} · DRIVER`}
        headerRight={headerRight}
        batteryPct={currentBattery}
        charging={Boolean(activeCharging)}
        tabs={navTabs}
        activeTab={tab}
        onTabChange={setTab}
      >
        {tab === 'home' && (
          <div className="space-y-3.5">
            {/* Driver Identity & Quick Credential Bar */}
            <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-emerald-950/[0.08] bg-white px-3 py-2.5 shadow-[0_2px_10px_-3px_rgba(15,42,42,0.06)]">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <InitialsAvatar
                  name={activeDriver?.name || 'Driver'}
                  color={activeDriver?.avatarColor || '#184a3a'}
                  size="sm"
                  online={driverOnline}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#6d8c83]">Active Driver</div>
                  <select
                    aria-label="Driver shift switcher"
                    value={activeDriver?.id || 'DRV-01'}
                    onChange={e => switchDriverAccount(e.target.value)}
                    className="w-full truncate bg-transparent text-xs font-extrabold text-[#12332c] outline-none cursor-pointer"
                  >
                    {drivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.unit || 'Unassigned'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDriverLoginOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#d6e5df] bg-[#f4f8f6] px-2.5 py-1.5 text-[10.5px] font-bold text-[#144736] transition hover:bg-[#e3f2eb] cursor-pointer"
              >
                <LogIn size={12} />
                <span>Sign In</span>
              </button>
            </div>

            {/* EV Status & Live Telemetry Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#195340] via-[#154535] to-[#0f3328] p-4 text-white shadow-md shadow-emerald-950/15">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[9.5px] font-extrabold tracking-[0.18em] text-emerald-200/90">
                    <Zap size={11} className="text-emerald-300" />
                    <span>EV TELEMETRY · {vehicle?.id || 'UNIT'}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold tracking-tight tabular-nums">{currentBattery}%</span>
                    <span className="text-sm font-semibold text-emerald-100/85 tabular-nums">
                      · {vehicle?.rangeKm ?? Math.round(currentBattery * 2.3)} km range
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-emerald-50/80">
                    {vehicle?.location} · {vehicle?.ltfrbCaseNo}
                  </div>
                </div>
                <StatusBadge status={vehicle?.status || 'available'} className="shrink-0 px-2.5 py-0.5 text-[9.5px] font-bold" />
              </div>

              <Progress
                value={currentBattery}
                className="mt-3 h-2 bg-white/15"
                indicatorClassName={currentBattery <= 25 ? 'bg-rose-400' : currentBattery <= 45 ? 'bg-amber-400' : 'bg-emerald-300'}
              />

              {canUpdateVehicle && vehicle && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateVehicleTelemetry(vehicle.id, { battery: Math.min(100, currentBattery + 5) })}
                    className="rounded-xl bg-white/12 px-2.5 py-1.5 text-[10.5px] font-bold transition hover:bg-white/20 cursor-pointer"
                  >
                    +5%
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVehicleTelemetry(vehicle.id, { battery: Math.max(5, currentBattery - 5) })}
                    className="rounded-xl bg-white/12 px-2.5 py-1.5 text-[10.5px] font-bold transition hover:bg-white/20 cursor-pointer"
                  >
                    -5%
                  </button>
                  <button
                    type="button"
                    onClick={pingGpsLocation}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-400/25 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-50 transition hover:bg-emerald-400/35 cursor-pointer"
                  >
                    <LocateFixed size={12} /> Share GPS
                  </button>
                  {activeCharging ? (
                    <button
                      type="button"
                      onClick={() => completeChargingSession(activeCharging.id, { endBatteryPct: 90 })}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-[10.5px] font-extrabold text-[#12332c] shadow-xs transition hover:bg-amber-300 cursor-pointer"
                    >
                      <BatteryCharging size={12} /> Stop Charge
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(vehicle.tripId)}
                      onClick={() => setChargingOpen(true)}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl bg-white/18 px-3 py-1.5 text-[10.5px] font-bold transition hover:bg-white/25 disabled:opacity-40 cursor-pointer"
                    >
                      <BatteryCharging size={12} /> Charge
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Incoming Pending Ride Requests */}
            {pendingRequests.length > 0 && canUpdateTrips && pendingRequests.map(req => (
              <div
                key={req.id}
                className="space-y-3 rounded-2xl border-2 border-amber-300/90 bg-white p-4 shadow-[0_6px_20px_-6px_rgba(230,162,60,0.28)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                    <span className="text-xs font-extrabold tracking-tight text-[#12332c]">
                      New Ride Request · {req.id}
                    </span>
                  </div>
                  <StatusBadge status="pending" className="px-2.5 py-0.5 text-[10px] font-bold" />
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-[#fafcfb] p-2.5">
                  <InitialsAvatar name={req.passenger} color="#184a3a" size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold text-[#12332c]">{req.passenger}</div>
                    <div className="text-[11px] font-medium text-[#608077]">
                      {req.isScheduled ? 'Scheduled booking request' : 'Immediate pickup request'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-lg font-extrabold text-[#144736] tabular-nums">{peso(req.fare)}</div>
                    <div className="text-[10px] font-bold text-[#6d8c83] tabular-nums">
                      {req.distanceKm} km · {req.payment}
                    </div>
                  </div>
                </div>

                {req.scheduledAtIso && (
                  <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/85 px-3 py-2 text-[11.5px] font-bold text-indigo-900">
                    <CalendarClock size={14} className="shrink-0 text-indigo-600" />
                    <span>{new Date(req.scheduledAtIso).toLocaleString('en-PH')}</span>
                  </div>
                )}

                <RouteTimeline pickup={req.pickup} dropoff={req.dropoff} compact />

                {!driverOnline && (
                  <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-800">
                    Switch to Online in the header above to accept this request.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    onClick={() => acceptTrip(req.id)}
                    disabled={!driverOnline}
                    className="h-10 rounded-xl bg-[#184a3a] text-xs font-extrabold hover:bg-[#133b2e]"
                  >
                    <CheckCircle2 size={15} /> Accept
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setDeclineModalTrip(req)}
                    className="h-10 rounded-xl border-rose-200 text-xs font-extrabold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle size={15} /> Decline
                  </Button>
                </div>
              </div>
            ))}

            {/* Active Ride Console */}
            {activeRide && canUpdateTrips && (
              <div className="space-y-3 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(15,42,42,0.08)]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.14em] text-[#6b8b82]">
                      ACTIVE RIDE · {activeRide.id} · {activeRide.channel?.toUpperCase()}
                    </div>
                    <h3 className="mt-0.5 text-[16px] font-extrabold text-[#12332c]">{statusLabel(activeRide.status)}</h3>
                  </div>
                  <StatusBadge status={activeRide.status} className="shrink-0 px-2.5 py-0.5 text-[10px] font-bold" />
                </div>

                <TripStepper steps={DRIVER_TRIP_STEPS} currentKey={activeRide.status} />

                <CorridorMap
                  interactive={false}
                  pickupPin={pickupPin}
                  dropoffPin={dropoffPin}
                  assignedUnit={vehicle}
                  distanceKm={activeRide.distanceKm}
                  overlayBanner={
                    activeRide.status === 'driver-en-route'
                      ? `Pick up ${activeRide.passenger}`
                      : statusLabel(activeRide.status)
                  }
                  heightClass="h-[138px]"
                />

                <RouteTimeline pickup={activeRide.pickup} dropoff={activeRide.dropoff} compact />

                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <InitialsAvatar name={activeRide.passenger} color="#184a3a" size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-[#12332c]">{activeRide.passenger}</div>
                      <div className="truncate text-[10.5px] text-[#608077]">
                        {activeRide.passengerPhoneMasked || 'Verified Passenger'} · {activeRide.payment}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label="Call passenger"
                      onClick={() => pushToast('Calling passenger via masked relay.')}
                      className="h-8.5 w-8.5 rounded-full bg-white"
                    >
                      <Phone size={14} />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label="Message passenger"
                      onClick={() => pushToast('Arrival message sent to passenger.')}
                      className="h-8.5 w-8.5 rounded-full bg-white"
                    >
                      <MessageSquare size={14} />
                    </Button>
                  </div>
                </div>

                <div>
                  {activeRide.status === 'confirmed' && (
                    <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => advanceTrip(activeRide.id, 'driver-en-route')}>
                      Start En Route to Pickup
                    </Button>
                  )}
                  {activeRide.status === 'driver-en-route' && (
                    <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => advanceTrip(activeRide.id, 'arrived')}>
                      Mark Arrived at Pickup
                    </Button>
                  )}
                  {activeRide.status === 'arrived' && (
                    <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={() => advanceTrip(activeRide.id, 'in-progress')}>
                      Start Trip (In Progress)
                    </Button>
                  )}
                  {activeRide.status === 'in-progress' && (
                    <div className="space-y-3 rounded-xl border border-[#dfeae5] bg-[#f9fcfb] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-extrabold tracking-[0.12em] text-[#527369]">
                          SETTLE METER FARE & PAYMENT
                        </span>
                        <span className="rounded-full bg-[#e3f3ec] px-2.5 py-0.5 text-xs font-extrabold text-[#144736] tabular-nums">
                          Net {peso(netSettlementPhp)}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <Label className="text-[11px] font-bold text-[#527369]">Final Fare (Authorized Meter ₱)</Label>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            value={fareInput}
                            onChange={e => setFareInput(e.target.value)}
                            className="mt-1 h-9.5 text-sm font-extrabold tabular-nums"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[11px] font-bold text-[#527369]">Discount Type</Label>
                            <select
                              value={discountReason}
                              onChange={e => handleDiscountReasonChange(e.target.value)}
                              className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2 text-xs font-semibold text-[#184037]"
                            >
                              <option value="None">None</option>
                              <option value="Senior Citizen (20%)">Senior Citizen (20%)</option>
                              <option value="PWD (20%)">PWD (20%)</option>
                              <option value="Student (20%)">Student (20%)</option>
                              <option value="Authorized promo">Custom authorized</option>
                            </select>
                          </div>
                          <div>
                            <Label className="text-[11px] font-bold text-[#527369]">Discount (₱)</Label>
                            <Input
                              type="number"
                              min="0"
                              max={Number(fareInput) || 0}
                              value={discountInput}
                              onChange={e => setDiscountInput(e.target.value)}
                              className="mt-1 h-9 font-bold tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {['Cash', 'QR Ph'].map(p => (
                          <button
                            type="button"
                            key={p}
                            onClick={() => setPaymentMethod(p)}
                            className={cn(
                              'flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition cursor-pointer',
                              paymentMethod === p
                                ? 'border-[#184a3a] bg-[#eff8f4] text-[#144736] ring-1 ring-[#184a3a]'
                                : 'border-[#e3ece8] bg-white text-[#5c7c73]',
                            )}
                          >
                            {p === 'Cash' ? <Banknote size={14} /> : <QrCode size={14} />}
                            <span>{p}</span>
                          </button>
                        ))}
                      </div>

                      {paymentMethod === 'QR Ph' && (
                        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs">
                          <div>
                            <Label className="text-[10.5px] font-bold text-amber-900">QR Ph Merchant Receipt Ref</Label>
                            <Input value={qrReceiptRef} onChange={e => setQrReceiptRef(e.target.value)} className="mt-1 h-8.5 bg-white text-xs font-semibold" />
                          </div>
                          <label className="flex items-start gap-2 text-[11px] font-bold text-amber-900 cursor-pointer">
                            <input type="checkbox" checked={qrVerified} onChange={e => setQrVerified(e.target.checked)} className="mt-0.5" />
                            <span>I verified the actual QR Ph merchant receipt.</span>
                          </label>
                        </div>
                      )}

                      <Button className="h-11 w-full rounded-xl text-xs font-extrabold" onClick={completeTrip}>
                        Complete Trip & Record Ledger ({peso(netSettlementPhp)})
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Idle / Ready Card */}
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

            {/* Driver Quick Operations */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!driverOnline || vehicle?.status !== 'available'}
                onClick={() => setStreetHailOpen(true)}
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
                onClick={() => setDowntimeOpen(true)}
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
        )}

        {tab === 'schedule' && (
          <div className="space-y-4">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">CONFIRMED SCHEDULES</div>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Upcoming Scheduled Rides</h2>
              <div className="mt-2.5 space-y-2.5">
                {scheduledUpcoming.length ? scheduledUpcoming.map(sch => (
                  <div key={sch.id} className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-white p-3.5 text-xs shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <InitialsAvatar name={sch.passenger} color="#184a3a" size="sm" />
                        <div className="min-w-0">
                          <div className="truncate font-extrabold text-[#12332c]">{sch.passenger}</div>
                          <div className="text-[10px] font-semibold text-[#6b8b82]">{sch.id} · {sch.payment}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(sch.fare)}</div>
                        <StatusBadge status={sch.status} className="mt-0.5 px-2 py-0 text-[8.5px]" />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-900">
                      <CalendarClock size={13} className="shrink-0 text-indigo-600" />
                      <span>{new Date(sch.scheduledAtIso).toLocaleString('en-PH')}</span>
                    </div>

                    <RouteTimeline pickup={sch.pickup} dropoff={sch.dropoff} compact />

                    <Button
                      size="sm"
                      disabled={Boolean(activeRide)}
                      onClick={() => { advanceTrip(sch.id, 'driver-en-route'); setTab('home'); }}
                      className="h-9 w-full rounded-xl text-xs font-extrabold"
                    >
                      {activeRide ? 'Finish active ride first' : 'Start En Route'}
                    </Button>
                  </div>
                )) : (
                  <div className="rounded-2xl border border-dashed border-[#d1e1da] bg-white px-4 py-7 text-center">
                    <CalendarClock size={22} className="mx-auto text-[#8da8a0]" />
                    <div className="mt-1.5 text-xs font-bold text-[#244a42]">No confirmed scheduled rides yet</div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">ALL TRIPS</div>
                  <h3 className="mt-0.5 text-base font-extrabold text-[#102924]">Booking History ({driverTrips.length})</h3>
                </div>
                <div className="flex gap-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'completed', label: 'Done' },
                    { id: 'closed', label: 'Closed' },
                  ].map(f => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => setHistoryFilter(f.id)}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer',
                        historyFilter === f.id
                          ? 'bg-[#184a3a] text-white'
                          : 'border border-[#dce8e3] bg-white text-[#55756c]',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filteredHistory.map(t => (
                  <div key={t.id} className="space-y-2 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 text-xs shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#12332c]">{t.id} · {t.passenger}</span>
                      <StatusBadge status={t.status} className="px-2 py-0.5 text-[9px] font-bold" />
                    </div>
                    <RouteTimeline pickup={t.pickup} dropoff={t.dropoff} compact />
                    <div className="flex items-center justify-between border-t border-[#edf3f0] pt-2 text-[10.5px] text-[#6d8c83]">
                      <span>{t.scheduledAtIso ? new Date(t.scheduledAtIso).toLocaleString('en-PH') : t.requestedAt}</span>
                      <strong className="text-xs font-extrabold text-[#144736] tabular-nums">
                        {peso(t.fare)} · {t.payment}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'earnings' && (
          <div className="space-y-3.5">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">COLLECTIONS & TURNOVER</div>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Earnings & Remittance</h2>
            </div>

            {canReadEarnings && (
              <>
                <div className="rounded-2xl bg-gradient-to-br from-[#195340] via-[#154535] to-[#0f3328] p-4 text-white shadow-md shadow-emerald-950/15">
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/90">
                    Today&apos;s Shift Earnings
                  </div>
                  <div className="mt-1 text-3xl font-extrabold tabular-nums">{peso(shiftTotalPhp)}</div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-white/12 px-2.5 py-2">
                      <div className="text-[9.5px] font-semibold text-emerald-100/80">Trips</div>
                      <div className="mt-0.5 text-sm font-extrabold tabular-nums">
                        {completedTodayTrips.length + (activeDriver?.tripsToday || 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/12 px-2.5 py-2">
                      <div className="text-[9.5px] font-semibold text-emerald-100/80">Cash</div>
                      <div className="mt-0.5 text-sm font-extrabold tabular-nums">{peso(cashCollectedToday)}</div>
                    </div>
                    <div className="rounded-xl bg-white/12 px-2.5 py-2">
                      <div className="text-[9.5px] font-semibold text-emerald-100/80">QR Ph</div>
                      <div className="mt-0.5 text-sm font-extrabold tabular-nums">{peso(qrCollectedToday)}</div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmitRemittance} className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
                  <div className="text-xs font-extrabold text-[#12332c]">Submit Cash Remittance</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <Label className="text-[10.5px] font-bold text-[#527369]">Cash Amount (₱)</Label>
                      <Input type="number" min="1" value={remitCash} onChange={e => setRemitCash(e.target.value)} className="mt-1 h-9 text-xs font-bold tabular-nums" />
                    </div>
                    <div>
                      <Label className="text-[10.5px] font-bold text-[#527369]">Deposit Ref</Label>
                      <Input value={remitRef} onChange={e => setRemitRef(e.target.value)} className="mt-1 h-9 text-xs font-semibold" />
                    </div>
                  </div>
                  <Input placeholder="Shift handover note (optional)" value={remitNotes} onChange={e => setRemitNotes(e.target.value)} className="h-9 text-xs" />
                  <Button type="submit" size="sm" className="h-9.5 w-full rounded-xl text-xs font-extrabold">
                    Submit Remittance to Finance
                  </Button>
                </form>
              </>
            )}

            <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
              <div className="mb-2.5 text-xs font-extrabold text-[#12332c]">Recent Remittances</div>
              <div className="divide-y divide-[#edf3f0]">
                {remittances.length ? remittances.map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="truncate font-extrabold text-[#12332c]">{r.id} · {r.referenceNo}</div>
                      <div className="text-[10.5px] text-[#6d8c83]">{r.shiftDate}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-extrabold text-[#144736] tabular-nums">{peso(r.remittedAmountPhp)}</div>
                      <StatusBadge status={r.status} className="mt-0.5 px-2 py-0 text-[8.5px] font-bold" />
                    </div>
                  </div>
                )) : <p className="text-xs text-muted-foreground">No remittances submitted yet.</p>}
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-3.5">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">DRIVER & EV UNIT</div>
              <h2 className="mt-0.5 text-xl font-extrabold text-[#102924]">Profile & Charging Hubs</h2>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl bg-gradient-to-br from-[#195340] to-[#103429] p-4 text-white shadow-md shadow-emerald-950/15">
              <InitialsAvatar
                name={activeDriver?.name || 'Marco Reyes'}
                color="#257359"
                size="lg"
                online={driverOnline}
              />
              <div className="min-w-0 flex-1 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-base font-extrabold">{activeDriver?.name}</span>
                  <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">★ {activeDriver?.rating || 4.9}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-100/80">
                  {activeDriver?.id} · LTO: {activeDriver?.licenseNo}
                </div>
                <div className="mt-1.5 rounded-lg bg-white/12 px-2.5 py-1 text-[11px] font-semibold">
                  {vehicle?.id} · {vehicle?.plate} ({vehicle?.model}) · {vehicle?.ltfrbCaseNo}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.07] bg-white p-3.5 text-xs shadow-xs">
              <div>
                <div className="font-extrabold text-[#12332c]">Live GPS Location Sharing</div>
                <div className="text-[10.5px] text-[#6d8c83]">Streams telemetry coordinates to Dispatch</div>
              </div>
              <Switch checked={gpsSharing} onCheckedChange={setGpsSharing} />
            </div>

            <div className="space-y-2.5 rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
              <div className="text-xs font-extrabold text-[#12332c]">Charging Stations Directory</div>
              {chargingStations.map(st => (
                <div key={st.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#12332c]">{st.name}</div>
                    <div className="mt-0.5 text-[10.5px] text-[#608077]">
                      {st.chargerType} · {st.powerKw} kW · <strong className="text-[#144736]">{st.availableBays}/{st.totalBays} bays</strong>
                    </div>
                  </div>
                  <StatusBadge status={st.status} className="shrink-0 px-2 py-0.5 text-[8.5px] font-bold" />
                </div>
              ))}
            </div>

            <Alert className="rounded-2xl">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-[11px]">
                Phase 1 pilot: driver-entered battery telemetry and manual hub charging logs.
              </AlertDescription>
            </Alert>
          </div>
        )}
      </MobileShell>

      {/* Decline Booking Dialog */}
      <Dialog open={Boolean(declineModalTrip)} onOpenChange={open => !open && setDeclineModalTrip(null)}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Decline Request {declineModalTrip?.id}</DialogTitle>
            <DialogDescription>Passenger and Main Admin will be notified immediately that this request was declined.</DialogDescription>
          </DialogHeader>
          <form onSubmit={confirmDecline} className="space-y-3">
            <div>
              <Label>Reason for declining</Label>
              <Input value={declineReason} onChange={e => setDeclineReason(e.target.value)} className="mt-1" required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDeclineModalTrip(null)}>Cancel</Button>
              <Button type="submit" variant="destructive">Confirm Decline</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Driver Credential Login Modal */}
      <Dialog open={driverLoginOpen} onOpenChange={setDriverLoginOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Driver In-Cab Sign In</DialogTitle>
            <DialogDescription>Authenticate driver credentials via `/api/auth/login` (demo password: buktramco2026).</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDriverLogin} className="space-y-3">
            <div>
              <Label>Driver email</Label>
              <Input value={drvEmail} onChange={e => setDrvEmail(e.target.value)} className="mt-1" required />
            </div>
            <div>
              <Label>Password</Label>
              <Input type="password" value={drvPass} onChange={e => setDrvPass(e.target.value)} className="mt-1" required />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['marco.reyes@buktramco.ph', 'jessa.lim@buktramco.ph', 'rodel.tan@buktramco.ph'].map(addr => (
                <button
                  type="button"
                  key={addr}
                  onClick={() => setDrvEmail(addr)}
                  className="rounded-lg border border-border bg-[#f7fbf9] px-2.5 py-1 text-[10.5px] font-bold text-[#184a3a] hover:bg-[#e5f3ec] cursor-pointer"
                >
                  {addr.split('@')[0]}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDriverLoginOpen(false)}>Cancel</Button>
              <Button type="submit">Sign in</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Street Hail Dialog */}
      <Dialog open={streetHailOpen} onOpenChange={setStreetHailOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Log Street-Hail Trip</DialogTitle>
            <DialogDescription>Walk-up trip recorded directly into the central ledger.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStreetHail} className="space-y-3">
            <div><Label>Walk-in passenger label</Label><Input value={hailPassenger} onChange={e => setHailPassenger(e.target.value)} className="mt-1" required /></div>
            <div><Label>Pickup location</Label><Input list="hail-landmarks" value={hailPickup} onChange={e => setHailPickup(e.target.value)} className="mt-1" required /></div>
            <div><Label>Drop-off location</Label><Input list="hail-landmarks" value={hailDropoff} onChange={e => setHailDropoff(e.target.value)} className="mt-1" required /></div>
            <datalist id="hail-landmarks">{PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}</datalist>
            <div>
              <Label>Payment method</Label>
              <select value={hailPayment} onChange={e => setHailPayment(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
                <option value="Cash">Cash</option>
                <option value="QR Ph">QR Ph</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setStreetHailOpen(false)}>Cancel</Button>
              <Button type="submit">Start metered trip</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Start Charging Dialog */}
      <Dialog open={chargingOpen} onOpenChange={setChargingOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Start EV Charging Session</DialogTitle>
            <DialogDescription>Select a charging hub for {vehicle?.id}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStartCharging} className="space-y-3">
            <div>
              <Label>Charging hub</Label>
              <select value={stationId} onChange={e => setStationId(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
                {chargingStations.filter(s => s.status !== 'maintenance').map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.availableBays}/{s.totalBays} bays)</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setChargingOpen(false)}>Cancel</Button>
              <Button type="submit">Start charging</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Downtime Dialog */}
      <Dialog open={downtimeOpen} onOpenChange={setDowntimeOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Log Vehicle Downtime ({vehicle?.id})</DialogTitle>
            <DialogDescription>Record maintenance, inspection, or low-battery hold.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogDowntime} className="space-y-3">
            <div>
              <Label>Reason</Label>
              <select value={downtimeReason} onChange={e => setDowntimeReason(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
                <option value="maintenance">Scheduled maintenance</option>
                <option value="inspection">LTFRB / safety inspection</option>
                <option value="low-battery">Low battery hold</option>
                <option value="connectivity">In-cab connectivity issue</option>
              </select>
            </div>
            <div><Label>Notes</Label><Input value={downtimeNotes} onChange={e => setDowntimeNotes(e.target.value)} placeholder="Describe downtime reason..." className="mt-1" required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDowntimeOpen(false)}>Cancel</Button>
              <Button type="submit">Record downtime</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
