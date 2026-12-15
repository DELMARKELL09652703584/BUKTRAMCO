import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

function PasswordField({ id, value, onChange, placeholder, required = false, minLength = 6 }) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative mt-1">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        minLength={minLength}
        required={required}
        className="bg-white pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6d8c83] hover:text-[#184a3a] cursor-pointer"
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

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
                <span className="text-[11px] text-muted-foreground tabular-nums">{new Date(h.changedAt).toLocaleTimeString('en-PH')}</span>
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#5c7c73]">{h.note} ({h.changedByRole})</div>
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
          <div><Label>Vehicle model</Label><Input value={model} onChange={e => setModel(e.target.value)} className="mt-1" required /></div>
          <div><Label>Primary service zone</Label><Input value={zone} onChange={e => setZone(e.target.value)} className="mt-1" required /></div>
          <div><Label>LTFRB Region X case no.</Label><Input value={ltfrbCaseNo} onChange={e => setLtfrbCaseNo(e.target.value)} className="mt-1" required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save Vehicle</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for registering a new licensed driver with Admin-issued login credentials and optional EV unit.
 */
export function AddDriverModal({
  open,
  onOpenChange,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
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
          <DialogDescription>
            Create the driver roster profile and Driver App login credentials used to sign in on mobile.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Full name</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="Juan Dela Cruz" required className="mt-1" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>LTO Driver License No.</Label><Input value={licenseNo} onChange={e => setLicenseNo(e.target.value)} required className="mt-1" /></div>
            <div><Label>Mobile number</Label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="09171234567" className="mt-1" /></div>
          </div>
          <div className="space-y-2.5 rounded-xl border border-emerald-950/[0.08] bg-[#f7fbf9] p-3.5">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#184a3a]">
              Driver App Account Credentials
            </div>
            <div>
              <Label>Driver login email</Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="driver.name@buktramco.ph"
                required
                className="mt-1 bg-white"
              />
            </div>
            <div>
              <Label>Initial password (min. 6 chars)</Label>
              <PasswordField
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Create driver password"
                required
              />
            </div>
          </div>
          <div>
            <Label>Assign EV unit (optional)</Label>
            <AdminSelect value={unit} onChange={e => setUnit(e.target.value)} className="mt-1 h-10 w-full">
              <option value="">Unassigned</option>
              {fleet.map(v => <option key={v.id} value={v.id}>{v.id} ({v.model})</option>)}
            </AdminSelect>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create Driver Account</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for Admin to provision or reset a driver's Driver App login email and password.
 */
export function DriverAccountModal({
  driver,
  onClose,
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
}) {
  return (
    <Dialog open={Boolean(driver)} onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Driver Login Credentials · {driver?.name}</DialogTitle>
          <DialogDescription>
            Set or reset the Driver App email and password for {driver?.id}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Driver login email</Label>
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1" />
          </div>
          <div>
            <Label>New password (min. 6 chars)</Label>
            <PasswordField
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter new driver password"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save Credentials</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for registering a new cooperative tenant workspace.
 */
export function AddOrganizationModal({
  open,
  onOpenChange,
  orgName,
  setOrgName,
  orgRegion,
  setOrgRegion,
  onSubmit,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Cooperative Organization</DialogTitle>
          <DialogDescription>Register a new tenant workspace in the platform directory.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Organization name</Label><Input value={orgName} onChange={e => setOrgName(e.target.value)} required className="mt-1" /></div>
          <div><Label>Operating region</Label><Input value={orgRegion} onChange={e => setOrgRegion(e.target.value)} required className="mt-1" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create Tenant</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Dialog for creating a new RBAC user account across platform roles.
 */
export function CreateUserModal({
  open,
  onOpenChange,
  fullName,
  setFullName,
  email,
  setEmail,
  password,
  setPassword,
  role,
  setRole,
  creatableRoles = [],
  formatRoleLabel,
  driverId,
  setDriverId,
  drivers,
  phone,
  setPhone,
  onSubmit,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Provision Authorized Personnel Account</DialogTitle>
          <DialogDescription>Set an initial sign-in password (min. 6 characters) matching your role provisioning scope.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Full name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} required className="mt-1" /></div>
          <div><Label>Work Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1" /></div>
          <div>
            <Label>Initial Password (min. 6 chars)</Label>
            <PasswordField
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required={false}
            />
          </div>
          <div>
            <Label>Assigned Role</Label>
            <AdminSelect value={role} onChange={e => setRole(e.target.value)} className="mt-1 h-10 w-full">
              {creatableRoles.map(r => (
                <option key={r} value={r}>{formatRoleLabel ? formatRoleLabel(r) : r}</option>
              ))}
            </AdminSelect>
          </div>
          {role === 'driver' && (
            <div>
              <Label>Link Driver Profile</Label>
              <AdminSelect value={driverId} onChange={e => setDriverId(e.target.value)} className="mt-1 h-10 w-full">
                <option value="">Select driver</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.id})</option>)}
              </AdminSelect>
            </div>
          )}
          <div><Label>Mobile number</Label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="09171234567" className="mt-1" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create Account</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
