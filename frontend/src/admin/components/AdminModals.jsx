import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

/**
 * Audit inspection dialog showing booking status transition history and schedule lock.
 */
export function BookingAuditModal({
  inspectBooking,
  onClose,
  inspectedSchedule,
  inspectedHistory,
}) {
  return (
    <Dialog open={Boolean(inspectBooking)} onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Booking Process Audit · {inspectBooking?.id}</DialogTitle>
          <DialogDescription>
            {inspectBooking?.passenger} · {inspectBooking?.pickup} → {inspectBooking?.dropoff}
          </DialogDescription>
        </DialogHeader>
        {inspectedSchedule && (
          <div className="rounded-xl border border-emerald-200 bg-[#eff8f4] p-3 text-xs">
            <div className="font-extrabold text-[#144736]">Reserved Schedule Slot ({inspectedSchedule.scheduleStatus})</div>
            <div className="mt-1 font-medium text-[#2c5449]">
              {new Date(inspectedSchedule.scheduledStart).toLocaleString('en-PH')} — {new Date(inspectedSchedule.scheduledEnd).toLocaleTimeString('en-PH')} ({inspectedSchedule.vehicleId})
            </div>
          </div>
        )}
        <div className="max-h-[300px] space-y-2 overflow-y-auto">
          {inspectedHistory.length ? inspectedHistory.map(h => (
            <div key={h.id} className="rounded-xl border border-border bg-[#f8fbfa] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#12332c]">
                  {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                </span>
                <span className="text-[10.5px] text-muted-foreground tabular-nums">{new Date(h.changedAt).toLocaleTimeString('en-PH')}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#607f76]">{h.note} ({h.changedByRole})</div>
            </div>
          )) : <p className="text-xs text-muted-foreground">No status transition logs recorded yet.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for registering a new EV unit in the cooperative fleet.
 */
export function AddVehicleModal({
  open,
  onOpenChange,
  plate,
  setPlate,
  model,
  setModel,
  zone,
  setZone,
  ltfrbCaseNo,
  setLtfrbCaseNo,
  onSubmit,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register EV Taxi Unit</DialogTitle>
          <DialogDescription>Add an authorized electric vehicle to the BUKTRAMCO cooperative fleet.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Plate number</Label><Input value={plate} onChange={e => setPlate(e.target.value)} placeholder="BKM 1009" className="mt-1" required /></div>
          <div><Label>Model</Label><Input value={model} onChange={e => setModel(e.target.value)} className="mt-1" required /></div>
          <div><Label>Primary zone</Label><Input value={zone} onChange={e => setZone(e.target.value)} className="mt-1" required /></div>
          <div><Label>LTFRB Region X case no.</Label><Input value={ltfrbCaseNo} onChange={e => setLtfrbCaseNo(e.target.value)} className="mt-1" required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save vehicle</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for registering a new licensed driver and assigning an optional EV unit.
 */
export function AddDriverModal({
  open,
  onOpenChange,
  name,
  setName,
  licenseNo,
  setLicenseNo,
  phone,
  setPhone,
  unit,
  setUnit,
  fleet,
  onSubmit,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register Cooperative Driver</DialogTitle>
          <DialogDescription>Add a licensed BUKTRAMCO driver and optionally assign an EV unit.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Full name</Label><Input value={name} onChange={e => setName(e.target.value)} required className="mt-1" /></div>
          <div><Label>LTO Driver License No.</Label><Input value={licenseNo} onChange={e => setLicenseNo(e.target.value)} required className="mt-1" /></div>
          <div><Label>Mobile number (stored masked)</Label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="09171234567" className="mt-1" /></div>
          <div>
            <Label>Assign EV unit (optional)</Label>
            <select value={unit} onChange={e => setUnit(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
              <option value="">Unassigned</option>
              {fleet.map(v => <option key={v.id} value={v.id}>{v.id} ({v.model})</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Add driver</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
