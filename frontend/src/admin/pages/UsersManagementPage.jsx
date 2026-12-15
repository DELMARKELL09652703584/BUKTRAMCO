import React from 'react';
import { KeyRound, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { CreateUserModal } from '@/admin/components/AdminModals.jsx';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import {
  canCreateRole, formatRoleLabel, getCreatableRoles, ROLE_META,
} from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

/**
 * RBAC User & Personnel account management with search bar, provisioning scope helper,
 * role filtering, password resets, and active account toggles.
 */
export default function UsersManagementPage({ filterRole = null, title = 'Staff & User Accounts' }) {
  const { currentUser, users, drivers, createUser, updateUser, pushToast } = useApp();
  const actorRole = currentUser?.role || '';
  const creatableRoles = getCreatableRoles(actorRole);
  const canProvision = creatableRoles.length > 0 && (!filterRole || canCreateRole(actorRole, filterRole));
  const defaultNewRole = filterRole && canCreateRole(actorRole, filterRole)
    ? filterRole
    : (creatableRoles[0] || '');

  const [roleFilter, setRoleFilter] = React.useState(filterRole || 'all');
  const [query, setQuery] = React.useState('');
  const [addOpen, setAddOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [role, setRole] = React.useState(defaultNewRole);
  const effectiveNewRole = creatableRoles.includes(role) ? role : defaultNewRole;
  const [phone, setPhone] = React.useState('');
  const [driverId, setDriverId] = React.useState('');

  const [resetTarget, setResetTarget] = React.useState(null);
  const [newUserPassword, setNewUserPassword] = React.useState('');

  const effectiveFilter = filterRole || roleFilter;
  const visible = users.filter(u => {
    const matchRole = effectiveFilter === 'all' || u.role === effectiveFilter;
    const matchText = `${u.fullName} ${u.email} ${u.id} ${formatRoleLabel(u.role)}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchRole && matchText;
  });

  async function handleCreate(e) {
    e.preventDefault();
    const res = await createUser({
      fullName,
      email,
      ...(password.trim() ? { password: password.trim() } : {}),
      role: effectiveNewRole,
      phone,
      driverId: effectiveNewRole === 'driver' ? driverId : null,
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

  const canResetRowPassword = target => {
    if (target.role === 'super_admin' && actorRole !== 'super_admin') return false;
    if (['super_admin', 'cooperative_admin'].includes(actorRole)) return true;
    return ['operations_manager', 'management'].includes(actorRole) && target.role === 'driver';
  };

  return (
    <div className="space-y-5">
      {creatableRoles.length > 0 && !filterRole && (
        <Alert className="rounded-2xl border-[#d6e7df] bg-[#f4faf7]">
          <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
          <AlertDescription className="text-xs font-medium text-[#224b40]">
            As <strong>{formatRoleLabel(actorRole)}</strong>, you can create &amp; manage:{' '}
            <span className="font-bold text-[#102924]">
              {creatableRoles.map(r => formatRoleLabel(r)).join(', ')}
            </span>.
          </AlertDescription>
        </Alert>
      )}

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
          <div>
            <CardTitle>{title} ({visible.length})</CardTitle>
            <CardDescription>
              {actorRole === 'super_admin' && 'Create Cooperative Admin accounts and audit system access across tenants.'}
              {actorRole === 'cooperative_admin' && 'Create Executive Board, Operations, Finance, Dispatch, Fleet, Support & Driver accounts.'}
              {['operations_manager', 'management'].includes(actorRole) && 'Manage cooperative Driver logins and reset driver credentials.'}
              {actorRole === 'customer_support' && 'View passenger accounts for customer support inquiries.'}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSearchInput value={query} onChange={setQuery} placeholder="Search name, email, or ID..." />
            {!filterRole && (
              <AdminSelect aria-label="Filter by role" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
                <option value="all">All roles ({users.length})</option>
                {Object.keys(ROLE_META).map(r => (
                  <option key={r} value={r}>{ROLE_META[r].label}</option>
                ))}
              </AdminSelect>
            )}
            {canProvision && (
              <Button size="sm" onClick={() => setAddOpen(true)} className="h-9.5 rounded-xl font-bold">
                <UserPlus size={14} /> Add Account
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {visible.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Assigned Role</TableHead>
                  <TableHead>Contact (Masked)</TableHead>
                  <TableHead>Account Status</TableHead>
                  <TableHead className="text-right">Security</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map(u => {
                  const editableRole = canCreateRole(actorRole, u.role);
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-bold text-[#102924]">{u.fullName}</div>
                        <div className="text-[11px] font-medium text-[#607f76]">{u.id}</div>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-[#183b32]">{u.email}</TableCell>
                      <TableCell>
                        {editableRole && creatableRoles.length > 1 ? (
                          <AdminSelect
                            aria-label={`Change role for ${u.fullName}`}
                            value={u.role}
                            onChange={e => updateUser(u.id, { role: e.target.value })}
                            className="h-9"
                          >
                            {creatableRoles.map(r => (
                              <option key={r} value={r}>{formatRoleLabel(r)}</option>
                            ))}
                          </AdminSelect>
                        ) : (
                          <Badge variant="outline" className="text-[11px] font-bold text-[#184a3a]">
                            {formatRoleLabel(u.role)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-[#5d7c73]">{u.phoneMasked || '—'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={u.isActive !== false}
                            disabled={u.role === 'super_admin' && actorRole !== 'super_admin'}
                            onCheckedChange={checked => updateUser(u.id, { isActive: checked })}
                          />
                          <span className="text-xs font-semibold text-[#47685e]">
                            {u.isActive !== false ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {canResetRowPassword(u) ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => { setResetTarget(u); setNewUserPassword(''); }}
                            className="h-8.5 gap-1.5 rounded-xl border-[#cfe0d9] text-xs font-bold text-[#184a3a]"
                          >
                            <KeyRound size={12} />
                            Reset Password
                          </Button>
                        ) : (
                          <span className="text-xs text-[#8ba49d]">View only</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <AdminEmptyState
              icon={Users}
              title="No matching accounts"
              description="Try clearing your search or selecting All roles."
              actionLabel="Reset filters"
              onAction={() => { setQuery(''); if (!filterRole) setRoleFilter('all'); }}
            />
          )}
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
          role={effectiveNewRole}
          setRole={setRole}
          creatableRoles={creatableRoles}
          formatRoleLabel={formatRoleLabel}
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
    </div>
  );
}
