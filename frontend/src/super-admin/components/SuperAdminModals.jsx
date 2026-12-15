import React from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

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
            <Button type="submit">Create tenant</Button>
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
          <DialogTitle>Create RBAC User Account</DialogTitle>
          <DialogDescription>Set a custom password or leave blank to use default <code>buktramco2026</code>.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div><Label>Full name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} required className="mt-1" /></div>
          <div><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1" /></div>
          <div><Label>Password (optional, min. 6 chars)</Label><Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="buktramco2026" minLength={6} className="mt-1" /></div>
          <div>
            <Label>Role</Label>
            <select value={role} onChange={e => setRole(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
              <option value="dispatch">Dispatcher</option>
              <option value="management">Management</option>
              <option value="finance">Finance</option>
              <option value="driver">Driver</option>
              <option value="passenger">Passenger</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          {role === 'driver' && (
            <div>
              <Label>Link driver profile</Label>
              <select value={driverId} onChange={e => setDriverId(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
                <option value="">Select driver</option>
                {drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.id})</option>)}
              </select>
            </div>
          )}
          <div><Label>Mobile number</Label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="09171234567" className="mt-1" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Create user</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
