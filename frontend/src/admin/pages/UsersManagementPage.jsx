import React from 'react';
import { KeyRound, UserPlus } from 'lucide-react';
import { CreateUserModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

/**
 * RBAC User & Dispatcher account management page supporting role filtering,
 * role reassignment, password resets, active toggles, and account provisioning.
 */
export default function UsersManagementPage({ filterRole = null, title = 'User & Dispatcher Management' }) {
  const { users, drivers, createUser, updateUser, pushToast } = useApp();
  const [roleFilter, setRoleFilter] = React.useState(filterRole || 'all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [role, setRole] = React.useState(filterRole || 'dispatch');
  const [phone, setPhone] = React.useState('');
  const [driverId, setDriverId] = React.useState('');

  const [resetTarget, setResetTarget] = React.useState(null);
  const [newUserPassword, setNewUserPassword] = React.useState('');

  const effectiveFilter = filterRole || roleFilter;
  const visible = users.filter(u => effectiveFilter === 'all' || u.role === effectiveFilter);

  async function handleCreate(e) {
    e.preventDefault();
    const res = await createUser({
      fullName,
      email,
      ...(password.trim() ? { password: password.trim() } : {}),
      role,
      phone,
      driverId: role === 'driver' ? driverId : null,
    });
    if (res) {
      setFullName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setAddOpen(false);
    }
  }

  async function handlePasswordReset(e) {
    e.preventDefault();
    if (!resetTarget) return;
    if (newUserPassword.length < 6) {
      pushToast('Password must be at least 6 characters.', 'error');
      return;
    }
    const updated = await updateUser(resetTarget.id, { password: newUserPassword });
    if (updated) {
      pushToast(`Password updated for ${resetTarget.fullName}.`);
      setNewUserPassword('');
      setResetTarget(null);
    }
  }

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Create and manage authenticated RBAC accounts for Dispatchers, Management, Finance, Drivers, and Passengers</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!filterRole && (
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-3 text-xs font-bold text-[#184a3a]">
              <option value="all">All roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="management">Management</option>
              <option value="dispatch">Dispatchers</option>
              <option value="finance">Finance</option>
              <option value="driver">Drivers</option>
              <option value="passenger">Passengers</option>
            </select>
          )}
          <Button size="sm" onClick={() => setAddOpen(true)}><UserPlus size={14} /> Add account</Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Phone (Masked)</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Security</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(u => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{u.fullName}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83]">{u.id}</div>
                </TableCell>
                <TableCell className="text-xs font-medium">{u.email}</TableCell>
                <TableCell>
                  <select
                    value={u.role}
                    onChange={e => updateUser(u.id, { role: e.target.value })}
                    className="h-8.5 rounded-lg border border-input bg-white px-2.5 text-xs font-bold capitalize text-[#184a3a]"
                  >
                    {['super_admin', 'management', 'dispatch', 'finance', 'driver', 'passenger'].map(r => (
                      <option key={r} value={r}>{r.replace('_', ' ')}</option>
                    ))}
                  </select>
                </TableCell>
                <TableCell className="text-xs text-[#607f76]">{u.phoneMasked || '—'}</TableCell>
                <TableCell>
                  <Switch checked={u.isActive !== false} onCheckedChange={checked => updateUser(u.id, { isActive: checked })} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => { setResetTarget(u); setNewUserPassword(''); }}
                    className="h-8 gap-1 rounded-lg text-[11px] font-bold"
                  >
                    <KeyRound size={12} />
                    Reset Password
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <CreateUserModal
        open={addOpen}
        onOpenChange={setAddOpen}
        fullName={fullName}
        setFullName={setFullName}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        role={role}
        setRole={setRole}
        driverId={driverId}
        setDriverId={setDriverId}
        drivers={drivers}
        phone={phone}
        setPhone={setPhone}
        onSubmit={handleCreate}
      />

      <Dialog open={Boolean(resetTarget)} onOpenChange={open => { if (!open) setResetTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set New Account Password</DialogTitle>
            <DialogDescription>
              Update sign-in password for <strong>{resetTarget?.fullName}</strong> ({resetTarget?.email}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordReset} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-reset-user-pass">New Password (min. 6 characters)</Label>
              <Input
                id="admin-reset-user-pass"
                type="password"
                minLength={6}
                value={newUserPassword}
                onChange={e => setNewUserPassword(e.target.value)}
                placeholder="Enter new password"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>Cancel</Button>
              <Button type="submit">Update Password</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
