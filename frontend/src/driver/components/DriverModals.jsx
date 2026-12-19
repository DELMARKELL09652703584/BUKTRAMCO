import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input, PasswordInput } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import { PILOT_LANDMARKS } from '@/lib/utils.js';

/**
 * Driver App operational modals: Decline Reason, In-Cab Sign In,
 * Walk-in Street Hail entry, EV Charging session start, and Vehicle Downtime log.
 */
export default function DriverModals({
  declineModalTrip,
  setDeclineModalTrip,
  declineReason,
  setDeclineReason,
  onConfirmDecline,
  driverLoginOpen,
  setDriverLoginOpen,
  drvEmail,
  setDrvEmail,
  drvPass,
  setDrvPass,
  onDriverLogin,
  streetHailOpen,
  setStreetHailOpen,
  hailPassenger,
  setHailPassenger,
  hailPickup,
  setHailPickup,
  hailDropoff,
  setHailDropoff,
  hailPayment,
  setHailPayment,
  onStreetHail,
  chargingOpen,
  setChargingOpen,
  vehicle,
  chargingStations,
  stationId,
  setStationId,
  onStartCharging,
  downtimeOpen,
  setDowntimeOpen,
  downtimeReason,
  setDowntimeReason,
  downtimeNotes,
  setDowntimeNotes,
  onLogDowntime,
}) {
  return (
    <>
      <Dialog open={Boolean(declineModalTrip)} onOpenChange={open => !open && setDeclineModalTrip(null)}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Decline Request {declineModalTrip?.id}</DialogTitle>
            <DialogDescription>Passenger and Main Admin will be notified immediately that this request was declined.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onConfirmDecline} className="space-y-3">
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

      <Dialog open={driverLoginOpen} onOpenChange={setDriverLoginOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Driver In-Cab Sign In</DialogTitle>
            <DialogDescription>Sign in with your cooperative-issued Driver email and password.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onDriverLogin} className="space-y-3">
            <div>
              <Label>Driver Email</Label>
              <Input value={drvEmail} onChange={e => setDrvEmail(e.target.value)} placeholder="driver@buktramco.ph" className="mt-1" required />
            </div>
            <div>
              <Label>Password</Label>
              <PasswordInput value={drvPass} onChange={e => setDrvPass(e.target.value)} placeholder="Enter password" wrapperClassName="mt-1" required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDriverLoginOpen(false)}>Cancel</Button>
              <Button type="submit">Sign In</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={streetHailOpen} onOpenChange={setStreetHailOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Log Street-Hail Trip</DialogTitle>
            <DialogDescription>Walk-up trip recorded directly into the central ledger.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onStreetHail} className="space-y-3">
            <div><Label>Walk-in passenger label</Label><Input value={hailPassenger} onChange={e => setHailPassenger(e.target.value)} className="mt-1" required /></div>
            <div><Label>Pickup location</Label><Input list="hail-landmarks" value={hailPickup} onChange={e => setHailPickup(e.target.value)} className="mt-1" required /></div>
            <div><Label>Drop-off location</Label><Input list="hail-landmarks" value={hailDropoff} onChange={e => setHailDropoff(e.target.value)} className="mt-1" required /></div>
            <datalist id="hail-landmarks">{PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}</datalist>
            <div>
              <Label>Payment Method</Label>
              <Select value={hailPayment} onChange={e => setHailPayment(e.target.value)} className="mt-1 h-10 w-full text-sm">
                <option value="Cash">Cash</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Credit Card">Credit Card</option>
                <option value="GCash">GCash</option>
                <option value="QR Ph">QR Ph</option>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setStreetHailOpen(false)}>Cancel</Button>
              <Button type="submit">Start Metered Trip</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={chargingOpen} onOpenChange={setChargingOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Start EV Charging Session</DialogTitle>
            <DialogDescription>Select a charging hub for {vehicle?.id}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onStartCharging} className="space-y-3">
            <div>
              <Label>Charging Hub</Label>
              <Select value={stationId} onChange={e => setStationId(e.target.value)} className="mt-1 h-10 w-full text-sm">
                {chargingStations.filter(s => s.status !== 'maintenance').map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.availableBays}/{s.totalBays} bays)</option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setChargingOpen(false)}>Cancel</Button>
              <Button type="submit">Start Charging</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={downtimeOpen} onOpenChange={setDowntimeOpen}>
        <DialogContent className="max-w-[390px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Log Vehicle Downtime ({vehicle?.id})</DialogTitle>
            <DialogDescription>Record maintenance, inspection, or low-battery hold.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onLogDowntime} className="space-y-3">
            <div>
              <Label>Reason</Label>
              <Select value={downtimeReason} onChange={e => setDowntimeReason(e.target.value)} className="mt-1 h-10 w-full text-sm">
                <option value="maintenance">Scheduled maintenance</option>
                <option value="inspection">LTFRB / safety inspection</option>
                <option value="low-battery">Low battery hold</option>
                <option value="connectivity">In-cab connectivity issue</option>
              </Select>
            </div>
            <div><Label>Notes</Label><Input value={downtimeNotes} onChange={e => setDowntimeNotes(e.target.value)} placeholder="Describe downtime reason..." className="mt-1" required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDowntimeOpen(false)}>Cancel</Button>
              <Button type="submit">Record Downtime</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
