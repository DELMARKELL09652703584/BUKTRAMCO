import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bookmark,
  Briefcase,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Home,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Star,
  WalletCards,
  X,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, SwapRouteButton } from '@/components/mobile/MobilePrimitives.jsx';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import {
  cn,
  DEBIT_CARD_NETWORKS,
  detectCardNetwork,
  formatPaymentDisplay,
  isCardPaymentMethod,
  MAJOR_CARD_NETWORKS,
  peso,
  PILOT_LANDMARKS,
  USER_PAYMENT_METHODS,
} from '@/lib/utils.js';

const DISCOUNT_OPTIONS = [
  'None',
  'Senior Citizen (20%)',
  'PWD (20%)',
  'Student (20%)',
];

const METHOD_ICONS = {
  Cash: Banknote,
  'Debit Card': WalletCards,
  'Credit Card': CreditCard,
  'QR Ph': QrCode,
};

/**
 * Clean 2-step EV Ride Booking & Checkout flow:
 * Step 1: Grab-inspired connected route box, Saved Places, schedule toggle & upfront fare estimate.
 * Step 2: Eligible EV unit selection, Cash / Debit Card / Credit Card (all major brands) / QR Ph checkout.
 */
export default function BookingForm({
  pickup,
  setPickup,
  dropoff,
  setDropoff,
  pinTarget,
  setPinTarget,
  pickupPin,
  dropoffPin,
  onLandmarkClick,
  onUseGps,
  onSwapRoute,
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
  onSelectDriver,
  fleet,
  estDistanceKm,
  fareEstimate,
  outsidePilot,
  payment,
  setPayment,
  cardBrand = 'Visa',
  setCardBrand,
  cardLast4 = '',
  setCardLast4,
  savedCards = [],
  onSaveCard,
  discountNote,
  setDiscountNote,
  onOpenQrModal,
  onSubmit,
}) {
  const { savedPlaces, savePlace, deleteSavedPlace } = useApp();
  const [step, setStep] = React.useState(1);
  const [showMap, setShowMap] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [placeLabel, setPlaceLabel] = React.useState('Home');
  const [placeAddress, setPlaceAddress] = React.useState('');
  const [savingPlace, setSavingPlace] = React.useState(false);
  const [savingCard, setSavingCard] = React.useState(false);

  const canProceedStep2 = Boolean(
    pickup.trim()
    && dropoff.trim()
    && pickup.trim().toLowerCase() !== dropoff.trim().toLowerCase(),
  );

  const cardNetworks = payment === 'Debit Card' ? DEBIT_CARD_NETWORKS : MAJOR_CARD_NETWORKS;
  const activePaymentSummary = formatPaymentDisplay(payment, cardBrand, cardLast4);

  async function handleSavePlace(e) {
    e.preventDefault();
    const targetAddr = (placeAddress || dropoff || pickup).trim();
    if (!targetAddr) return;
    setSavingPlace(true);
    try {
      const saved = await savePlace({ label: placeLabel.trim() || 'Favorite', address: targetAddr });
      if (saved) {
        setPlaceAddress('');
        setSaveOpen(false);
      }
    } finally {
      setSavingPlace(false);
    }
  }

  function handleCardDigitsChange(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    const detected = detectCardNetwork(digits);
    if (detected && setCardBrand) {
      setCardBrand(detected);
    }
    setCardLast4?.(digits.slice(-4));
  }

  async function handleSaveCurrentCard() {
    if (!onSaveCard || cardLast4.length !== 4) return;
    setSavingCard(true);
    try {
      await onSaveCard({
        cardType: payment,
        cardBrand,
        cardLast4,
        label: `${cardBrand} ${payment === 'Debit Card' ? 'Debit' : 'Credit'} •••• ${cardLast4}`,
        isDefault: true,
      });
    } finally {
      setSavingCard(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_16px_-4px_rgba(11,31,58,0.06)]"
    >
      {step === 1 ? (
        <>
          {/* Header & Ride Timing Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-[#0b1f3a]">Where to?</h2>
              <p className="text-[11px] text-slate-500">Set pickup &amp; destination</p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              {[
                { id: 'now', label: 'Now', icon: Clock },
                { id: 'scheduled', label: 'Schedule', icon: CalendarClock },
              ].map(({ id, label, icon: Icon }) => {
                const active = scheduleMode === id;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setScheduleMode(id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                      active
                        ? 'bg-[#2563eb] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#0b1f3a]',
                    )}
                  >
                    <Icon size={11} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Connected Grab-Style Route Input Card */}
          <div className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex w-5 shrink-0 flex-col items-center">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-600/20">
                  <span className="h-2 w-2 rounded-full bg-[#2563eb]" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold text-slate-500">Pickup location</div>
                <input
                  list="pilot-landmarks"
                  value={pickup}
                  onFocus={() => setPinTarget('pickup')}
                  onChange={e => setPickup(e.target.value)}
                  placeholder="Enter pickup point"
                  className="w-full bg-transparent py-0.5 text-[13px] font-semibold text-[#0b1f3a] placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={onUseGps}
                title="Use current GPS"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[10.5px] font-semibold text-[#2563eb] shadow-2xs transition hover:bg-[#eff6ff] cursor-pointer"
              >
                <LocateFixed size={11} />
                <span>GPS</span>
              </button>
            </div>

            <div className="my-1.5 flex items-center gap-2.5">
              <div className="flex w-5 shrink-0 justify-center">
                <span className="h-3.5 w-[1.5px] border-l border-dashed border-slate-300" />
              </div>
              <div className="h-px flex-1 bg-slate-200/80" />
              <SwapRouteButton onClick={onSwapRoute} />
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex w-5 shrink-0 justify-center">
                <MapPin size={15} className="text-amber-500" fill="currentColor" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold text-slate-500">Destination</div>
                <input
                  list="pilot-landmarks"
                  value={dropoff}
                  onFocus={() => setPinTarget('dropoff')}
                  onChange={e => setDropoff(e.target.value)}
                  placeholder="Where are you going?"
                  className="w-full bg-transparent py-0.5 text-[13px] font-semibold text-[#0b1f3a] placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <datalist id="pilot-landmarks">
            {PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}
          </datalist>

          {locationStatus && (
            <p className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-[#1d4ed8]">
              {locationStatus}
            </p>
          )}

          {/* Saved Destinations Strip */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-600">Saved Places</span>
              <button
                type="button"
                onClick={() => {
                  setPlaceAddress(dropoff || pickup);
                  setSaveOpen(v => !v);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#2563eb] transition hover:bg-blue-100 cursor-pointer"
              >
                <Plus size={11} />
                <span>Save place</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(savedPlaces || []).map(place => {
                const lower = String(place.label || '').toLowerCase();
                const PlaceIcon = lower.includes('home') ? Home : lower.includes('work') ? Briefcase : Bookmark;
                return (
                  <div
                    key={place.id}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white text-[11px] font-medium text-[#0b1f3a] shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDropoff(place.address);
                        setPinTarget('dropoff');
                      }}
                      title={`Set destination to ${place.address}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 hover:text-[#2563eb] cursor-pointer"
                    >
                      <PlaceIcon size={11} className="text-[#2563eb]" />
                      <span>{place.label}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${place.label}`}
                      onClick={() => deleteSavedPlace(place.id)}
                      className="pr-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X size={10} />
                    </button>
                  </div>
                );
              })}
              {(!savedPlaces || savedPlaces.length === 0) && (
                <span className="text-[11px] text-slate-400">
                  Save Home or Work for 1-tap booking
                </span>
              )}
            </div>

            {saveOpen && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-3 gap-2">
                  <Select
                    value={placeLabel}
                    onChange={e => setPlaceLabel(e.target.value)}
                    className="h-8.5 text-xs font-semibold"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Campus">School</option>
                    <option value="Favorite">Favorite</option>
                  </Select>
                  <Input
                    value={placeAddress}
                    onChange={e => setPlaceAddress(e.target.value)}
                    placeholder="Landmark or barangay"
                    className="col-span-2 h-8.5 bg-white text-xs"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <Button type="button" size="sm" variant="outline" onClick={() => setSaveOpen(false)} className="h-7.5 rounded-lg text-[11px]">
                    Cancel
                  </Button>
                  <Button type="button" size="sm" disabled={savingPlace} onClick={handleSavePlace} className="h-7.5 rounded-lg text-[11px]">
                    {savingPlace ? 'Saving...' : 'Save Place'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Corridor Stops Tray */}
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600">
              Quick stops ({pinTarget === 'pickup' ? 'sets Pickup' : 'sets Destination'})
            </span>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {PILOT_LANDMARKS.map(l => {
                const isSelected = (pinTarget === 'pickup' ? pickup : dropoff) === l.name;
                return (
                  <button
                    type="button"
                    key={l.name}
                    onClick={() => onLandmarkClick(l.name)}
                    className={cn(
                      'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                      isSelected
                        ? 'border-[#2563eb] bg-[#eff6ff] font-semibold text-[#2563eb]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                    )}
                  >
                    {l.name}
                  </button>
                );
              })}
            </div>
          </div>

          {scheduleMode === 'scheduled' && (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-blue-200 bg-[#eff6ff]/70 p-3">
              <div>
                <Label className="text-[11px] font-semibold text-[#0b1f3a]">Pickup Date</Label>
                <Input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="mt-1 h-9 bg-white text-xs" />
              </div>
              <div>
                <Label className="text-[11px] font-semibold text-[#0b1f3a]">Pickup Time</Label>
                <Input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} className="mt-1 h-9 bg-white text-xs" />
              </div>
            </div>
          )}

          {/* Optional Interactive Map */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowMap(v => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <MapIcon size={13} className="text-[#2563eb]" />
                <span>{showMap ? 'Hide corridor map' : 'Pin locations on map'}</span>
              </span>
              {showMap ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
            </button>

            {showMap && (
              <CorridorMap
                interactive
                pickupName={pickup}
                dropoffName={dropoff}
                pickupPin={pickupPin}
                dropoffPin={dropoffPin}
                pinTarget={pinTarget}
                onPinTargetChange={setPinTarget}
                onLandmarkClick={onLandmarkClick}
                onUseGps={onUseGps}
                nearbyUnits={fleet.filter(u => u.status === 'available')}
                distanceKm={estDistanceKm}
                heightClass="h-[155px]"
              />
            )}
          </div>

          {outsidePilot && (
            <Alert variant="warning" className="py-2.5 text-xs">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <div>
                <AlertTitle className="text-xs font-bold">Outside Pilot Corridor</AlertTitle>
                <AlertDescription className="text-[11px]">
                  Service currently covers Valencia City and Malaybalay City.
                </AlertDescription>
              </div>
            </Alert>
          )}

          {fareEstimate && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#f8fafc] px-3.5 py-2.5 text-xs">
              <div>
                <div className="text-[10.5px] font-medium text-slate-500">Estimated Meter Fare</div>
                <div className="font-bold text-[#0b1f3a] tabular-nums">
                  {estDistanceKm} km · {activePaymentSummary}
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-extrabold text-[#2563eb] tabular-nums">
                  {peso(fareEstimate.estimate)}
                </div>
                <div className="text-[10px] text-slate-500">Cash, Cards &amp; QR Ph</div>
              </div>
            </div>
          )}

          <Button
            type="button"
            disabled={!canProceedStep2}
            onClick={() => setStep(2)}
            className="h-11.5 w-full gap-2 rounded-xl bg-[#2563eb] text-sm font-bold text-white shadow-sm hover:bg-[#1d4ed8]"
          >
            <span>Choose EV Taxi &amp; Payment</span>
            <ArrowRight size={15} />
          </Button>
        </>
      ) : (
        <>
          {/* Step 2 Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#0b1f3a] transition hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Edit Route</span>
            </button>
            <div className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-bold text-[#2563eb] tabular-nums">
              {estDistanceKm} km · {fareEstimate ? peso(fareEstimate.estimate) : 'Metered'}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
            <MapPin size={14} className="shrink-0 text-[#2563eb]" />
            <span className="truncate font-semibold text-[#0b1f3a]">
              {pickup} <span className="text-slate-400">→</span> {dropoff}
            </span>
          </div>

          {/* Driver / EV Unit Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0b1f3a]">Select Your EV Driver</span>
              <span className="text-[11px] font-semibold text-[#2563eb]">
                {eligibleDriversCount} ready
              </span>
            </div>

            <div className="space-y-2">
              {driverCards.map(d => {
                const selected = effectiveSelectedDriver?.id === d.id;
                const batteryTone = (d.battery ?? 80) <= 25
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : (d.battery ?? 80) <= 45
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                return (
                  <button
                    type="button"
                    key={d.id}
                    disabled={!d.eligible}
                    onClick={() => onSelectDriver(d.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition cursor-pointer',
                      selected
                        ? 'border-[#2563eb] bg-[#eff6ff]/65 ring-1 ring-[#2563eb]'
                        : d.eligible
                          ? 'border-slate-200 bg-white hover:border-slate-300'
                          : 'cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-60',
                    )}
                  >
                    <InitialsAvatar
                      name={d.name}
                      color={d.avatarColor || '#2563eb'}
                      size="sm"
                      online={d.eligible}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[#0b1f3a]">{d.name}</span>
                        <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-amber-600">
                          <Star size={10} fill="currentColor" />
                          {(d.rating || 4.9).toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500">
                        {d.unit || 'EV Taxi'} · {d.plate || 'Corridor Unit'}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className={cn('inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums', batteryTone)}>
                        {d.battery ?? 80}% · {d.rangeKm ?? 170} km
                      </span>
                      <div className={cn('mt-1 text-[10.5px] font-semibold', d.eligible ? 'text-[#2563eb]' : 'text-slate-500')}>
                        {d.eligible ? (selected ? 'Selected' : 'Tap to pick') : d.reason}
                      </div>
                    </div>
                  </button>
                );
              })}

              {eligibleDriversCount === 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  No EV taxi currently meets range or schedule requirements for this trip. Try switching schedule time or destination.
                </div>
              )}
            </div>
          </div>

          {/* Preferred Checkout Payment Method */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0b1f3a]">Payment Method</span>
              <span className="text-[10.5px] font-medium text-slate-500">
                Cash &amp; Major Cards accepted
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {USER_PAYMENT_METHODS.map(({ id, label, shortDesc }) => {
                const Icon = METHOD_ICONS[id] || CreditCard;
                const active = payment === id;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => {
                      setPayment(id);
                      if (id === 'Debit Card' && !DEBIT_CARD_NETWORKS.includes(cardBrand)) {
                        setCardBrand?.('Visa');
                      } else if (id === 'Credit Card' && !MAJOR_CARD_NETWORKS.includes(cardBrand)) {
                        setCardBrand?.('Visa');
                      }
                    }}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-2.5 text-left transition cursor-pointer',
                      active
                        ? 'border-[#2563eb] bg-[#eff6ff]/80 ring-1 ring-[#2563eb]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70',
                    )}
                  >
                    <div className={cn('flex items-center gap-1.5 text-xs font-bold', active ? 'text-[#2563eb]' : 'text-[#0b1f3a]')}>
                      <Icon size={14} />
                      <span>{label}</span>
                    </div>
                    <span className="mt-0.5 truncate text-[10px] text-slate-500 w-full">
                      {shortDesc}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Major Debit / Credit Card Details Drawer */}
            {isCardPaymentMethod(payment) && (
              <div className="space-y-2.5 rounded-2xl border border-blue-200/80 bg-slate-50/80 p-3">
                {savedCards.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-semibold text-slate-600">Saved Cards</div>
                    <div className="flex flex-wrap gap-1.5">
                      {savedCards.map(sc => {
                        const isChosen = payment === sc.cardType && cardBrand === sc.cardBrand && cardLast4 === sc.cardLast4;
                        return (
                          <button
                            type="button"
                            key={sc.id}
                            onClick={() => {
                              setPayment(sc.cardType);
                              setCardBrand?.(sc.cardBrand);
                              setCardLast4?.(sc.cardLast4 || '');
                            }}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition cursor-pointer',
                              isChosen
                                ? 'border-[#2563eb] bg-[#2563eb] text-white'
                                : 'border-slate-200 bg-white text-[#0b1f3a] hover:border-slate-300',
                            )}
                          >
                            <CreditCard size={11} />
                            <span>{sc.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#0b1f3a]">
                      Select {payment} Network
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500">
                      <ShieldCheck size={11} className="text-[#2563eb]" />
                      Encrypted
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cardNetworks.map(brand => {
                      const activeBrand = cardBrand === brand;
                      return (
                        <button
                          type="button"
                          key={brand}
                          onClick={() => setCardBrand?.(brand)}
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                            activeBrand
                              ? 'border-[#2563eb] bg-[#2563eb] text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                          )}
                        >
                          {brand}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Label className="text-[10.5px] font-semibold text-slate-600">
                      Last 4 digits or card prefix (optional)
                    </Label>
                    <Input
                      inputMode="numeric"
                      maxLength={16}
                      value={cardLast4}
                      onChange={e => handleCardDigitsChange(e.target.value)}
                      placeholder="e.g. 4242 (auto-detects Visa/MC/Amex/JCB)"
                      className="mt-1 h-8.5 bg-white text-xs font-semibold tabular-nums"
                    />
                  </div>
                  {onSaveCard && cardLast4.length === 4 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingCard}
                      onClick={handleSaveCurrentCard}
                      className="h-8.5 shrink-0 rounded-xl border-blue-200 bg-white px-2.5 text-[11px] font-semibold text-[#2563eb] hover:bg-[#eff6ff]"
                    >
                      {savingCard ? 'Saving...' : 'Save Card'}
                    </Button>
                  )}
                </div>

                <p className="text-[10.5px] leading-relaxed text-slate-500">
                  All major {payment.toLowerCase()}s ({cardNetworks.join(', ')}) accepted via in-cab POS / card terminal.
                </p>
              </div>
            )}

            {payment === 'QR Ph' && (
              <button
                type="button"
                onClick={onOpenQrModal}
                className="flex w-full items-center justify-between rounded-xl border border-blue-200 bg-[#eff6ff] px-3 py-2 text-[11px] font-semibold text-[#1d4ed8] hover:bg-blue-100/70 cursor-pointer"
              >
                <span>Pay via cooperative QR Ph standee inside cab</span>
                <span className="underline">View guide</span>
              </button>
            )}
          </div>

          <div>
            <Label className="text-[11px] font-semibold text-slate-600">Fare Discount Eligibility (Optional)</Label>
            <Select
              value={discountNote}
              onChange={e => setDiscountNote(e.target.value)}
              className="mt-1 h-9.5 w-full text-xs font-semibold text-[#0b1f3a]"
            >
              {DISCOUNT_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </Select>
          </div>

          <Button
            type="submit"
            disabled={!effectiveSelectedDriver}
            className="h-11.5 w-full rounded-xl bg-[#2563eb] text-sm font-bold text-white shadow-sm hover:bg-[#1d4ed8]"
          >
            {scheduleMode === 'scheduled'
              ? `Confirm Scheduled Ride · ${activePaymentSummary}`
              : `Confirm Ride (${fareEstimate ? peso(fareEstimate.estimate) : 'Meter'}) · ${payment}`}
          </Button>
        </>
      )}
    </form>
  );
}
