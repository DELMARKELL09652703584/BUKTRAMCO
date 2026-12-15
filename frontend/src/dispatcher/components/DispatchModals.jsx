import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { PILOT_LANDMARKS } from '@/lib/utils.js';

/**
 * Dispatcher modals: Assisted Hotline / Street-Hail entry dialog
 * and Manual Dispatch Fallback Override confirmation dialog.
 */
export default function DispatchModals({
  hotlineOpen,
  setHotlineOpen,
  bookingChannel,
  setBookingChannel,
  hotlinePassenger,
  setHotlinePassenger,
  hotlinePickup,
  setHotlinePickup,
  hotlineDropoff,
  setHotlineDropoff,
  hotlinePayment,
  setHotlinePayment,
  onSubmitHotlineBooking,
  overrideConfirmUnit,
  setOverrideConfirmUnit,
  onConfirmOverride,
}) {
  return (
    <>
      <Dialog open={hotlineOpen} onOpenChange={setHotlineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{bookingChannel === 'street-hail' ? 'Log a street hail' : 'New hotline request'}</DialogTitle>
            <DialogDescription>Create a booking record for a telephone caller or walk-in passenger.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmitHotlineBooking} className="space-y-3">
            <div>
              <Label>Booking channel</Label>
              <select value={bookingChannel} onChange={e => setBookingChannel(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm font-semibold">
                <option value="hotline">Hotline call</option>
                <option value="street-hail">Street hail</option>
              </select>
            </div>
            <div><Label>Passenger name</Label><Input required value={hotlinePassenger} onChange={e => setHotlinePassenger(e.target.value)} className="mt-1" /></div>
            <div><Label>Pickup location</Label><Input list="dispatch-landmarks" required value={hotlinePickup} onChange={e => setHotlinePickup(e.target.value)} className="mt-1" /></div>
            <div><Label>Drop-off location</Label><Input list="dispatch-landmarks" required value={hotlineDropoff} onChange={e => setHotlineDropoff(e.target.value)} className="mt-1" /></div>
            <datalist id="dispatch-landmarks">{PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}</datalist>
            <div>
              <Label>Payment method</Label>
              <select value={hotlinePayment} onChange={e => setHotlinePayment(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm font-semibold">
                <option value="Cash">Cash</option>
                <option value="QR Ph">QR Ph</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setHotlineOpen(false)}>Cancel</Button>
              <Button type="submit">Add to dispatch queue</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(overrideConfirmUnit)} onOpenChange={open => !open && setOverrideConfirmUnit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Manual Dispatch Fallback Override</DialogTitle>
            <DialogDescription>
              {overrideConfirmUnit?.id} failed automated EV Range Guard ({overrideConfirmUnit?.reason}). Proceeding logs an audit record under manual fallback mode.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOverrideConfirmUnit(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => onConfirmOverride(overrideConfirmUnit.id)}>Authorize manual override</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
