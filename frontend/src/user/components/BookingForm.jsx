import React from 'react';
import {
  ArrowLeft, Banknote, BookmarkPlus, CalendarClock, Check, ChevronDown, ChevronRight,
  LocateFixed, MapPin, QrCode, X,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, SwapRouteButton } from '@/components/mobile/MobilePrimitives.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import { cn, peso, PILOT_LANDMARKS } from '@/lib/utils.js';

/**
 * Progressive 2-step passenger ride booking flow:
 * Step 1: Map & Route selection (Pickup, Destination, Saved Places, Ride Now/Schedule)
 * Step 2: EV Cab driver selection, Cash/QR Ph payment, optional discount & confirmation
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
  discountNote,
  setDiscountNote,
  onOpenQrModal,
  onSubmit,
}) {
  const { savedPlaces, savePlace, deleteSavedPlace } = useApp();
  const [step, setStep] = React.useState(1);
  const [savingPlace, setSavingPlace] = React.useState(false);
  const [placeLabel, setPlaceLabel] = React.useState('Home');
  const [showDiscountPicker, setShowDiscountPicker] = React.useState(() => discountNote !== 'None');

  const routeReady = Boolean(pickup.trim() && dropoff.trim());

  async function handleSavePlace() {
    const addr = (pinTarget === 'pickup' ? pickup : dropoff).trim();
    if (!addr || !placeLabel.trim()) return;
    const saved = await savePlace({ label: placeLabel.trim(), address: addr });
    if (saved) setSavingPlace(false);
  }

  function handleFormSubmit(e) {
    if (step === 1) {
      e.preventDefault();
      if (routeReady) setStep(2);
      return;
    }
    onSubmit(e);
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-3.5">
      {step === 1 ? (
        <>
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
            landmarks={PILOT_LANDMARKS}
            nearbyUnits={fleet.filter(u => u.status === 'available')}
            distanceKm={estDistanceKm}
            heightClass="h-[195px]"
          />

          {/* Step 1: Clean Route & Schedule Card */}
          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">Where to?</span>
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                {[
                  { id: 'now', label: 'Ride Now' },
                  { id: 'scheduled', label: 'Schedule' },
                ].map(opt => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setScheduleMode(opt.id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                      scheduleMode === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800',
                    )}
                  >
                    {opt.id === 'scheduled' && <CalendarClock size={11} />}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50/70">
                <label className="flex items-center gap-2.5 px-3 py-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#0f523e]">
                    <LocateFixed size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-semibold text-slate-500">Pickup</div>
                    <input
                      list="buktramco-pilot-landmarks"
                      value={pickup}
                      onFocus={() => setPinTarget('pickup')}
                      onChange={e => setPickup(e.target.value)}
                      placeholder="Pickup location"
                      className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                      required
                    />
                  </div>
                </label>
                <div className="mx-3 border-t border-slate-200/80" />
                <label className="flex items-center gap-2.5 px-3 py-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <MapPin size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-semibold text-slate-500">Destination</div>
                    <input
                      list="buktramco-pilot-landmarks"
                      value={dropoff}
                      onFocus={() => setPinTarget('dropoff')}
                      onChange={e => setDropoff(e.target.value)}
                      placeholder="Enter destination"
                      className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                      required
                    />
                  </div>
                </label>
              </div>
              <SwapRouteButton onClick={onSwapRoute} />
            </div>

            {scheduleMode === 'scheduled' && (
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">Date</Label>
                  <Input
                    type="date"
                    value={scheduleDate}
                    onChange={e => setScheduleDate(e.target.value)}
                    className="mt-1 h-9 rounded-lg bg-white text-xs"
                    required
                  />
                </div>
                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">Time</Label>
                  <Input
                    type="time"
                    value={scheduleTime}
                    onChange={e => setScheduleTime(e.target.value)}
                    className="mt-1 h-9 rounded-lg bg-white text-xs"
                    required
                  />
                </div>
              </div>
            )}

            {/* Quick Saved & Landmark Chips */}
            <div className="mobile-scroll flex gap-1.5 overflow-x-auto pb-0.5">
              {(savedPlaces || []).map(pl => (
                <div key={pl.id} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 pl-2.5 pr-1 py-1 text-[11px] font-semibold text-[#0f523e]">
                  <button
                    type="button"
                    onClick={() => onLandmarkClick(pl.address)}
                    className="cursor-pointer hover:underline"
                  >
                    ★ {pl.label}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${pl.label}`}
                    onClick={() => deleteSavedPlace(pl.id)}
                    className="rounded-full p-0.5 text-emerald-700 hover:bg-white hover:text-rose-600 cursor-pointer"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSavingPlace(v => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <BookmarkPlus size={12} />
                Save
              </button>
              {PILOT_LANDMARKS.slice(0, 6).map(lm => {
                const active = (pinTarget === 'pickup' ? pickup : dropoff).toLowerCase().includes(lm.name.toLowerCase());
                return (
                  <button
                    type="button"
                    key={lm.name}
                    onClick={() => onLandmarkClick(lm.name)}
                    className={cn(
                      'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                      active
                        ? 'border-[#0f523e] bg-[#0f523e] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    {lm.name}
                  </button>
                );
              })}
            </div>

            {savingPlace && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                <Input
                  value={placeLabel}
                  onChange={e => setPlaceLabel(e.target.value)}
                  placeholder="Label (Home, Work...)"
                  className="h-8 flex-1 bg-white text-xs"
                />
                <Button type="button" size="sm" onClick={handleSavePlace} className="h-8 rounded-lg px-3 text-xs font-semibold">
                  Save Place
                </Button>
              </div>
            )}

            {locationStatus && (
              <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-[#0f523e]">
                {locationStatus}
              </p>
            )}
            <datalist id="buktramco-pilot-landmarks">
              {PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}
            </datalist>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={!routeReady}
            className="h-12 w-full justify-between rounded-2xl bg-[#0f523e] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#0b4030]"
          >
            <span>Choose EV Taxi</span>
            <span className="inline-flex items-center gap-1 font-bold tabular-nums">
              {fareEstimate === null ? 'Next' : `Est. ${peso(fareEstimate)} · ${estDistanceKm} km`}
              <ChevronRight size={17} />
            </span>
          </Button>
        </>
      ) : (
        <>
          {/* Step 2 Compact Route Summary Bar */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-xs">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <ArrowLeft size={13} /> Edit
            </button>
            <div className="min-w-0 flex-1 text-right">
              <div className="truncate text-xs font-semibold text-slate-900">
                {pickup} → {dropoff}
              </div>
              <div className="text-[11px] text-slate-500">
                {scheduleMode === 'scheduled' ? `${scheduleDate} · ${scheduleTime}` : 'Pickup now'} · {estDistanceKm} km
              </div>
            </div>
          </div>

          {/* Step 2 Driver Selection */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900">Select an EV Cab</div>
                <div className="text-[11px] text-slate-500">{eligibleDriversCount} ready near your pickup</div>
              </div>
            </div>

            <div className="space-y-2">
              {driverCards.map(drv => {
                const selected = effectiveSelectedDriver?.id === drv.id;
                return (
                  <button
                    type="button"
                    key={drv.id}
                    disabled={!drv.eligible}
                    onClick={() => onSelectDriver(drv.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
                      selected
                        ? 'border-[#0f523e] bg-emerald-50/60 ring-1 ring-[#0f523e]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70',
                    )}
                  >
                    <InitialsAvatar
                      name={drv.name}
                      color={drv.avatarColor || '#0f523e'}
                      size="md"
                      online={Boolean(drv.online && drv.eligible)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-bold text-slate-900">{drv.name}</span>
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 tabular-nums">
                          ★ {Number(drv.rating || 4.9).toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-medium text-slate-700">{drv.vehicleModel}</span>
                        <span>·</span>
                        <span>{drv.plate}</span>
                        <span>·</span>
                        <span className="font-medium text-[#0f523e] tabular-nums">{drv.battery}%</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {drv.eligible ? (
                        <>
                          <span className="text-[11px] font-semibold text-[#0f523e] tabular-nums">
                            {scheduleMode === 'scheduled' ? 'Ready' : `~${Math.max(3, (drv.name.length % 5) + 2)} min`}
                          </span>
                          <span
                            className={cn(
                              'flex h-5 w-5 items-center justify-center rounded-full border transition',
                              selected
                                ? 'border-[#0f523e] bg-[#0f523e] text-white'
                                : 'border-slate-300 bg-white',
                            )}
                          >
                            {selected && <Check size={11} strokeWidth={3} />}
                          </span>
                        </>
                      ) : (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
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
                Extended route area: subject to confirmed LTFRB Region X operating authority.
              </AlertDescription>
            </Alert>
          )}

          {/* Step 2 Payment & Optional Discount */}
          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-600">Estimated Meter Fare</div>
                <div className="text-[11px] text-slate-400">Authorized LTFRB rate</div>
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {fareEstimate === null ? '—' : peso(fareEstimate)}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Payment Method</span>
                {payment === 'QR Ph' && (
                  <button
                    type="button"
                    onClick={onOpenQrModal}
                    className="text-xs font-semibold text-[#0f523e] hover:underline cursor-pointer"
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
                      'flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer',
                      payment === p
                        ? 'border-[#0f523e] bg-emerald-50 text-[#0f523e] ring-1 ring-[#0f523e]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    {p === 'Cash' ? <Banknote size={15} /> : <QrCode size={15} />}
                    <span>{p}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={() => setShowDiscountPicker(v => !v)}
                className="flex w-full items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <span>Senior / PWD / Student discount {discountNote !== 'None' ? `(${discountNote.split(' ')[0]})` : '(Optional)'}</span>
                <ChevronDown size={14} className={cn('transition-transform', showDiscountPicker && 'rotate-180')} />
              </button>
              {showDiscountPicker && (
                <Select
                  id="passenger-discount-note"
                  aria-label="Discount note"
                  value={discountNote}
                  onChange={e => setDiscountNote(e.target.value)}
                  className="mt-2 h-9.5 w-full bg-slate-50 text-xs font-medium text-slate-800"
                >
                  <option value="None">Standard fare (no discount)</option>
                  <option value="Senior Citizen (ID on board)">Senior Citizen (ID verified on board)</option>
                  <option value="PWD (ID on board)">PWD (ID verified on board)</option>
                  <option value="Student (ID on board)">Student (ID verified on board)</option>
                </Select>
              )}
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={!effectiveSelectedDriver}
            className="h-12 w-full rounded-2xl bg-[#0f523e] text-sm font-semibold text-white shadow-sm hover:bg-[#0b4030]"
          >
            Confirm Booking{fareEstimate !== null ? ` · ${peso(fareEstimate)}` : ''}
          </Button>
        </>
      )}
    </form>
  );
}
