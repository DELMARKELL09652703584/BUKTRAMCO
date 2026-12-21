import { useClock } from '@/components/mobile/useClock.js';
import { useState } from 'react';
import { ArrowDownUp, ArrowRight, ArrowLeft, CalendarClock, CarFront, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorMap from '@/components/mobile/CorridorMap.jsx';
import { PILOT_LANDMARKS, peso } from '@/lib/utils.js';
import { PaymentChoices } from './PaymentChoices.jsx';

export default function BookingForm({
  pickup, setPickup, dropoff, setDropoff, pinTarget, setPinTarget, pickupPin, dropoffPin, onLandmarkClick, onUseGps,
  onSwapRoute, locationStatus, scheduleMode, setScheduleMode, scheduleDate, setScheduleDate, scheduleTime, setScheduleTime,
  driverCards, quoteError, onRetryQuote, eligibleDriversCount, effectiveSelectedDriver, onSelectDriver, fleet, estDistanceKm, fareEstimate,
  outsidePilot, payment, setPayment, discountNote, setDiscountNote, onOpenQrModal, onSubmit, submitting, isOffline,
}) {
  const { savedPlaces, savePlace, deleteSavedPlace } = useApp();
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const scheduled = scheduleMode === 'scheduled';
  const ready = pickup.trim() && dropoff.trim() && pickup.trim().toLowerCase() !== dropoff.trim().toLowerCase();
  const time = Date.parse(scheduleDate + 'T' + scheduleTime + ':00+08:00');
  const now = useClock();
  const invalidTime = scheduled && (!Number.isFinite(time) || time <= now);
  const valid = ready && !outsidePilot && !invalidTime && (review ? effectiveSelectedDriver : eligibleDriversCount > 0) && !isOffline;
  function changeStep(next) {
    setReview(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function submit(e) {
    e.preventDefault();
    if (!valid) return;
    if (review) return onSubmit(e);
    onSelectDriver(effectiveSelectedDriver?.id || driverCards.find(d => d.eligible).id);
    changeStep(true);
  }
  return <div className="ev-grid">
    <form className="ev-panel ev-stack" onSubmit={submit}>
      <div className="ev-row"><h2>{review ? 'Review your ride' : 'Plan your ride'}</h2><span className="ev-eyebrow">{review ? '2' : '1'} / 2</span></div>
      {review ? <>
        <button type="button" className="ev-link flex items-center gap-2 text-left" onClick={() => changeStep(false)}><ArrowLeft size={16}/>Edit route</button>
        <div><strong>{pickup} → {dropoff}</strong><p className="ev-hint">{scheduled ? scheduleDate + ' · ' + scheduleTime + ' PHT' : 'Pickup now'}</p></div>
        <label className="ev-field">Choose your driver
          <select value={effectiveSelectedDriver?.id || ''} onChange={e => onSelectDriver(e.target.value)}>
            {!effectiveSelectedDriver && <option value="" disabled>Choose another available driver</option>}
            {driverCards.map(d => <option key={d.id} value={d.id} disabled={!d.eligible}>{d.name} · {d.eligible ? d.vehicleModel + ' • ' + d.plate : 'Unavailable'}</option>)}
          </select>
        </label>
        {!scheduled && effectiveSelectedDriver?.etaMin > 0 && <p className="ev-hint">Estimated pickup in {effectiveSelectedDriver.etaMin} min</p>}
        <PaymentChoices value={payment} onChange={setPayment} onGuide={onOpenQrModal}/>
        <label className="ev-field">Discount
          <select value={discountNote} onChange={e => setDiscountNote(e.target.value)}>
            {['None','Senior Citizen (20%)','PWD (20%)','Student (20%)'].map(v => <option key={v}>{v}</option>)}
          </select>
        </label>
      </> : <>
        <div className="ev-switch" style={{ marginBottom: 0 }} role="group" aria-label="Pickup time">
          <button type="button" aria-pressed={!scheduled} onClick={() => setScheduleMode('now')}><CarFront/>Ride now</button>
          <button type="button" aria-pressed={scheduled} onClick={() => setScheduleMode('scheduled')}><CalendarClock/>Schedule</button>
        </div>
        {scheduled && <div className="grid grid-cols-2 gap-2">
          <label className="ev-field">Pickup date<input required type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)}/></label>
          <label className="ev-field">Time (PHT)<input required type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)}/></label>
        </div>}
        <div className="ev-route">
          <label><span className="ev-dot"/>Pickup<input list="ev-stops" required maxLength={180} onFocus={() => setPinTarget('pickup')} placeholder="Enter pickup" value={pickup} onChange={e => setPickup(e.target.value)}/></label>
          <button type="button" className="ev-icon" aria-label="Swap pickup and drop-off" onClick={onSwapRoute}><ArrowDownUp size={18}/></button>
          <label><MapPin size={17}/>Drop-off<input list="ev-stops" required maxLength={180} onFocus={() => setPinTarget('dropoff')} placeholder="Enter destination" value={dropoff} onChange={e => setDropoff(e.target.value)}/></label>
        </div>
        <datalist id="ev-stops">{PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name}/>)}</datalist>
        <div className="ev-row">
          <button className="ev-link inline-flex items-center gap-2" type="button" onClick={onUseGps}><LocateFixed size={17}/>Use my location</button>
          <button type="button" className="ev-link inline-flex items-center gap-2" onClick={() => { setAddress(pinTarget === 'pickup' ? pickup : dropoff); setSaving(true); }}><Plus size={17}/>Save place</button>
        </div>
        {locationStatus && <p role="status" className="ev-hint">{locationStatus}</p>}
        {saving && <div className="ev-stack bg-emerald-50 rounded-xl p-3">
          <label className="ev-field">Place name<input maxLength={36} placeholder="Home or work" value={label} onChange={e => setLabel(e.target.value)}/></label>
          <label className="ev-field">Address<input maxLength={180} value={address} onChange={e => setAddress(e.target.value)}/></label>
          <div className="ev-row"><button type="button" onClick={() => setSaving(false)}>Cancel</button>
          <button type="button" className="ev-primary" disabled={!label.trim() || !address.trim()} onClick={async () => { if (await savePlace({ label: label.trim(), address: address.trim() })) { setSaving(false); setLabel(''); } }}>Save address</button></div>
        </div>}
        {savedPlaces.length > 0 && <div>{savedPlaces.map(p => <div className="ev-row" key={p.id}>
          <button type="button" className="ev-link" onClick={() => onLandmarkClick(p.address)}>{p.label} · Set {pinTarget === 'pickup' ? 'pickup' : 'drop-off'}</button>
          <button type="button" className="ev-icon" aria-label={'Remove ' + p.label} onClick={() => window.confirm('Remove ' + p.label + '?') && deleteSavedPlace(p.id)}><Trash2 size={16}/></button>
        </div>)}</div>}
      </>}
      {!ready || outsidePilot || invalidTime ? <p role="alert" className="ev-warning">{invalidTime ? 'Choose a future pickup time.' : outsidePilot ? 'Choose a stop in Valencia or Malaybalay for the pilot.' : 'Choose two different stops.'}</p> :
        quoteError || isOffline ? <div role="alert" className="ev-warning">{isOffline ? 'Connect to the internet to check availability.' : <>{quoteError} <button type="button" className="ev-link" onClick={onRetryQuote}>Try again</button></>}</div> :
        <div className="ev-row bg-emerald-50 rounded-xl p-4" role="status"><div><strong>Estimated fare</strong>
          <small className="ev-hint">{estDistanceKm ? `${estDistanceKm} km · ~${Math.max(4, Math.round(estDistanceKm * 2.2))} min ride · Meter range ${peso(fareEstimate)}–${peso(fareEstimate + 15)}` : 'Checking your route…'}</small></div>
          <strong className="text-2xl">{fareEstimate ? peso(fareEstimate) : '—'}</strong></div>}
      {ready && !eligibleDriversCount && fareEstimate && <p className="ev-warning">No driver available for this route and time. Try a later pickup.</p>}
      <button className="ev-primary" type="submit" disabled={!valid || submitting || saving}>{submitting ? 'Sending request…' : review ? 'Confirm booking' : 'Choose driver & payment'}<ArrowRight size={18}/></button>
    </form>
    <div className="ev-stack">
      <div className="ev-panel ev-stack">
        <div className="ev-row"><h2>Route preview</h2><span className="ev-hint">{eligibleDriversCount} available EVs</span></div>
        <CorridorMap interactive={!review} pickupName={pickup} dropoffName={dropoff} pickupPin={pickupPin} dropoffPin={dropoffPin}
          pinTarget={pinTarget} onPinTargetChange={setPinTarget} onLandmarkClick={onLandmarkClick} onUseGps={onUseGps}
          nearbyUnits={fleet.filter(u => u.status === 'available')} distanceKm={estDistanceKm} heightClass="h-[245px] lg:h-[310px]"/>
        {!review && <details><summary className="font-semibold text-sm">Choose a stop for {pinTarget === 'pickup' ? 'pickup' : 'drop-off'}</summary>
          <div className="flex gap-2 flex-wrap mt-2">{PILOT_LANDMARKS.map(l => <button key={l.name} type="button" className="ev-secondary text-sm" onClick={() => onLandmarkClick(l.name)}>{l.name}</button>)}</div>
        </details>}
      </div>
    </div>
  </div>;
}
