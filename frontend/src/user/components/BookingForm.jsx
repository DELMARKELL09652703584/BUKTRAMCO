import React from 'react';
import { Banknote, BookmarkPlus, CalendarClock, Check, ChevronRight, LocateFixed, MapPin, QrCode, X } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { InitialsAvatar, SwapRouteButton } from '@/components/mobile/MobilePrimitives.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { cn, peso, PILOT_LANDMARKS } from '@/lib/utils.js';

/**
 * Interactive passenger ride booking form with map pins, route swapping,
 * Ride Now / Schedule picker, preferred EV driver selection, and fare estimate.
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
  const [savingPlace, setSavingPlace] = React.useState(false);
  const [placeLabel, setPlaceLabel] = React.useState('Home');

  async function handleSavePlace() {
    const addr = (pinTarget === 'pickup' ? pickup : dropoff).trim();
    if (!addr || !placeLabel.trim()) return;
    const saved = await savePlace({ label: placeLabel.trim(), address: addr });
    if (saved) setSavingPlace(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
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
        heightClass="h-[158px]"
      />

      {/* Route Picker */}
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
          <SwapRouteButton onClick={onSwapRoute} />
        </div>

        <div className="mobile-scroll mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {(savedPlaces || []).map(pl => (
            <div key={pl.id} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300 bg-[#eff8f3] pl-2.5 pr-1 py-0.5 text-[10px] font-bold text-[#144736]">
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
                className="rounded-full p-0.5 text-[#5a7d72] hover:bg-white hover:text-rose-600 cursor-pointer"
              >
                <X size={10} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSavingPlace(v => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#9ec2b6] bg-white px-2.5 py-1 text-[10px] font-bold text-[#184a3a] hover:bg-[#f1f8f5] cursor-pointer"
          >
            <BookmarkPlus size={11} />
            Save {pinTarget === 'pickup' ? 'Pickup' : 'Dest'}
          </button>
          {PILOT_LANDMARKS.slice(0, 6).map(lm => {
            const active = (pinTarget === 'pickup' ? pickup : dropoff).toLowerCase().includes(lm.name.toLowerCase());
            return (
              <button
                type="button"
                key={lm.name}
                onClick={() => onLandmarkClick(lm.name)}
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

        {savingPlace && (
          <div className="mt-2 flex items-center gap-1.5 rounded-xl border border-[#dfeae5] bg-[#f8fbfa] p-2 text-[11px]">
            <Input
              value={placeLabel}
              onChange={e => setPlaceLabel(e.target.value)}
              placeholder="Label (Home, Work...)"
              className="h-7.5 flex-1 bg-white text-xs"
            />
            <Button type="button" size="sm" onClick={handleSavePlace} className="h-7.5 rounded-lg px-2.5 text-[10.5px] font-bold">
              Save
            </Button>
          </div>
        )}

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

      {/* Choose Your Driver */}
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
                onClick={() => onSelectDriver(drv.id)}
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

      {/* Fare, Payment & Discount */}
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
                onClick={onOpenQrModal}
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

      <Button
        type="submit"
        size="lg"
        disabled={!effectiveSelectedDriver}
        className="user-cta-gradient h-12 w-full rounded-2xl text-[14px] font-extrabold shadow-md shadow-emerald-950/15"
      >
        <span>
          Confirm Booking Request
          {fareEstimate !== null ? ` · ${peso(fareEstimate)}` : ''}
        </span>
        <ChevronRight size={18} />
      </Button>
    </form>
  );
}
