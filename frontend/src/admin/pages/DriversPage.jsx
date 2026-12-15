import React from 'react';
import { KeyRound, Search, UserPlus } from 'lucide-react';
import { AddDriverModal, DriverAccountModal } from '@/admin/components/AdminModals.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

/**
 * Cooperative Driver Roster management page with EV unit assignment and shift availability toggle.
 */
export default function DriversPage() {
  const { currentUser, drivers, users, fleet, createDriver, provisionDriverAccount, updateDriver, updateDriverAvailability } = useApp();
  const canManageDrivers = hasPermission(currentUser?.role, 'drivers.manage.own');
  const [addOpen, setAddOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [licenseNo, setLicenseNo] = React.useState('K02-24-');
  const [phone, setPhone] = React.useState('');
  const [unit, setUnit] = React.useState('');

  const [credDriver, setCredDriver] = React.useState(null);
  const [credEmail, setCredEmail] = React.useState('');
  const [credPassword, setCredPassword] = React.useState('');
  const [query, setQuery] = React.useState('');

  const filteredDrivers = drivers.filter(d => {
    const linked = (users || []).find(u => u.role === 'driver' && u.driverId === d.id);
    return `${d.name} ${d.id} ${d.licenseNo} ${d.unit || ''} ${linked?.email || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  async function handleAdd(e) {
    e.preventDefault();
    const created = await createDriver({
      name,
      email,
      password,
      licenseNo,
      phone,
      unit: unit || null,
    });
    if (created) {
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setUnit('');
      setAddOpen(false);
    }
  }

  function openCredentialsModal(driver, linkedAccount) {
    setCredDriver(driver);
    setCredEmail(linkedAccount?.email || `${driver.name.toLowerCase().replace(/\s+/g, '.')}@buktramco.ph`);
    setCredPassword('');
  }

  async function handleSaveCredentials(e) {
    e.preventDefault();
    if (!credDriver) return;
    const saved = await provisionDriverAccount(credDriver.id, { email: credEmail, password: credPassword });
    if (saved) {
      setCredPassword('');
      setCredDriver(null);
    }
  }

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Driver Management &amp; Roster</CardTitle>
          <CardDescription>Provision driver accounts, login credentials, EV unit assignments, shift status, and collections</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search drivers or unit..."
              className="h-9 w-52 pl-8 text-xs"
            />
          </div>
          {canManageDrivers && <Button size="sm" onClick={() => setAddOpen(true)}><UserPlus size={14} /> Add driver &amp; account</Button>}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>Driver App Login</TableHead>
              <TableHead>License / Masked Phone</TableHead>
              <TableHead>Assigned EV</TableHead>
              <TableHead>Trips Today</TableHead>
              <TableHead>Earnings</TableHead>
              <TableHead>Shift Online</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDrivers.length ? filteredDrivers.map(d => {
              const linkedUser = (users || []).find(u => u.role === 'driver' && u.driverId === d.id);
              return (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="font-extrabold text-[#12332c]">{d.name}</div>
                    <div className="text-[10.5px] font-medium text-[#6d8c83]">{d.id}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {linkedUser ? (
                      <div className="font-semibold text-[#144736]">{linkedUser.email}</div>
                    ) : (
                      <div className="font-medium text-amber-700">No login account</div>
                    )}
                    {canManageDrivers && (
                      <button
                        type="button"
                        onClick={() => openCredentialsModal(d, linkedUser)}
                        className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#d6e5df] bg-[#f7fbf9] px-2 py-0.5 text-[10.5px] font-bold text-[#184a3a] hover:bg-[#e5f2ec] cursor-pointer"
                      >
                        <KeyRound size={11} />
                        <span>{linkedUser ? 'Reset login' : 'Set login'}</span>
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-semibold">{d.licenseNo}</div>
                    <div className="text-[10.5px] text-[#6d8c83]">{d.phoneMasked}</div>
                  </TableCell>
                  <TableCell>
                    <select
                      aria-label={`Vehicle for ${d.name}`}
                      value={d.unit || ''}
                      disabled={!canManageDrivers}
                      onChange={e => updateDriver(d.id, { unit: e.target.value || null })}
                      className="h-8.5 rounded-lg border border-input bg-white px-2.5 text-xs font-extrabold text-[#144736] disabled:opacity-65"
                    >
                      <option value="">Unassigned</option>
                      {fleet.map(v => <option key={v.id} value={v.id}>{v.id}</option>)}
                    </select>
                  </TableCell>
                  <TableCell className="font-bold tabular-nums">{d.tripsToday}</TableCell>
                  <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(d.earnings)}</TableCell>
                  <TableCell>
                    <Switch checked={Boolean(d.online)} disabled={!canManageDrivers} onCheckedChange={checked => updateDriverAvailability(d.id, checked)} />
                  </TableCell>
                  <TableCell><StatusBadge status={d.status} /></TableCell>
                </TableRow>
              );
            }) : (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-xs font-medium text-[#6d8c83]">
                  No drivers match &ldquo;{query}&rdquo;.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <AddDriverModal
        open={addOpen}
        onOpenChange={setAddOpen}
        name={name}
        setName={setName}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        licenseNo={licenseNo}
        setLicenseNo={setLicenseNo}
        phone={phone}
        setPhone={setPhone}
        unit={unit}
        setUnit={setUnit}
        fleet={fleet}
        onSubmit={handleAdd}
      />

      <DriverAccountModal
        driver={credDriver}
        onClose={() => setCredDriver(null)}
        email={credEmail}
        setEmail={setCredEmail}
        password={credPassword}
        setPassword={setCredPassword}
        onSubmit={handleSaveCredentials}
      />
    </Card>
  );
}
