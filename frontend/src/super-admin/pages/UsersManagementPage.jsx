import React from 'react';
import { UserPlus } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { CreateUserModal } from '@/super-admin/components/SuperAdminModals.jsx';

/**
 * RBAC User & Dispatcher account management page supporting role filtering,
 * role reassignment, active account toggles, and new account provisioning.
 */
export default function UsersManagementPage({ filterRole = null, title = 'User & Dispatcher Management' }) {
  const { users, drivers, createUser, updateUser } = useApp();
  const [roleFilter, setRoleFilter] = React.useState(filterRole || 'all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [role, setRole] = React.useState(filterRole || 'dispatch');
  const [phone, setPhone] = React.useState('');
  const [driverId, setDriverId] = React.useState('');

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

  return (
    <Card className="super-admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Create and manage authenticated RBAC accounts for Dispatchers, Finance, Management, Drivers, and Passengers</CardDescription>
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
    </Card>
  );
}
