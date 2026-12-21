import React from 'react';
import { Ban, CheckCircle2, Clock, FileCheck2, KeyRound, ShieldAlert, UserPlus, Users, Wifi } from 'lucide-react';
import { AddDriverModal, DriverAccountModal } from '@/admin/components/AdminModals.jsx';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { peso } from '@/lib/utils.js';

function getDriverExpiryState(dateStr) {
  if (!dateStr) return { label: 'Not set', variant: 'outline' };
  const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (Number.isNaN(days)) return { label: dateStr, variant: 'outline' };
  if (days < 0) return { label: `Expired (${dateStr})`, variant: 'destructive' };
  if (days <= 30) return { label: `Due (${dateStr})`, variant: 'warning' };
  return { label: dateStr, variant: 'success' };
}

/**
 * Cooperative Driver Roster management page with summary KPI strip,
 * Driver App credential provisioning, accreditation/expiry, shift scheduling, EV unit assignment, and suspension.
 */
export default function DriversPage() {
  const { currentUser, adminProfile, drivers, users, fleet, createDriver, provisionDriverAccount, updateDriver, updateDriverAvailability } = useApp();
  const canManageDrivers = hasPermission(getEffectiveRole(currentUser, adminProfile), 'drivers.manage.own');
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

  const [shiftDriver, setShiftDriver] = React.useState(null);
  const [shiftFrom, setShiftFrom] = React.useState('05:00');
  const [shiftUntil, setShiftUntil] = React.useState('22:00');
  const [compDriver, setCompDriver] = React.useState(null);
  const [accredNo, setAccredNo] = React.useState('');
  const [accredExp, setAccredExp] = React.useState('');
  const [licExp, setLicExp] = React.useState('');
  const [query, setQuery] = React.useState('');

  const driverAccountMap = React.useMemo(() => {
    const map = new Map();
    (users || []).filter(u => u.role === 'driver' && u.driverId).forEach(u => map.set(u.driverId, u));
    return map;
  }, [users]);

  const filteredDrivers = drivers.filter(d => {
    const linked = driverAccountMap.get(d.id);
    return `${d.name} ${d.id} ${d.licenseNo} ${d.unit || ''} ${linked?.email || ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  const onlineCount = drivers.filter(d => d.online).length;
  const assignedEvCount = drivers.filter(d => Boolean(d.unit)).length;
  const missingLoginCount = drivers.filter(d => !driverAccountMap.has(d.id)).length;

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

  function openShiftModal(driver) {
    setShiftDriver(driver);
    setShiftFrom(driver.availableFrom || '05:00');
    setShiftUntil(driver.availableUntil || '22:00');
  }

  function openComplianceModal(driver) {
    setCompDriver(driver);
    setAccredNo(driver.accreditationNo || `BKM-ACC-${String(driver.id).replace('DRV-', '')}`);
    setAccredExp(driver.accreditationExpiry || '');
    setLicExp(driver.licenseExpiry || '');
  }

  async function handleSaveCompliance(e) {
    e.preventDefault();
    if (!compDriver) return;
    await updateDriver(compDriver.id, {
      accreditationNo: accredNo,
      accreditationExpiry: accredExp,
      licenseExpiry: licExp,
    });
    setCompDriver(null);
  }

  async function handleSaveShift(e) {
    e.preventDefault();
    if (!shiftDriver) return;
    await updateDriver(shiftDriver.id, { availableFrom: shiftFrom, availableUntil: shiftUntil });
    setShiftDriver(null);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Users} label="Registered Drivers" value={drivers.length} note="Cooperative driver roster" tone="emerald" />
        <PortalStatCard icon={Wifi} label="Online on Shift" value={onlineCount} note={`${drivers.length - onlineCount} currently offline`} tone="sky" />
        <PortalStatCard icon={CheckCircle2} label="EV Assigned" value={`${assignedEvCount} / ${drivers.length}`} note="Linked to cooperative EV unit" tone="emerald" />
        <PortalStatCard
          icon={ShieldAlert}
          label="Missing App Login"
          value={missingLoginCount}
          note={missingLoginCount > 0 ? 'Set login credentials below' : 'All drivers have app logins'}
          tone={missingLoginCount > 0 ? 'amber' : 'emerald'}
        />
      </div>

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="text-[#0b1f3a]">Driver Roster &amp; Shift Scheduling ({filteredDrivers.length})</CardTitle>
            <CardDescription>Create driver profiles, manage logins, schedule shift hours, assign EVs, and verify accreditation.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSearchInput value={query} onChange={setQuery} placeholder="Search drivers, ID, or unit..." />
            {canManageDrivers && (
              <Button size="sm" onClick={() => setAddOpen(true)} className="h-9.5 rounded-xl bg-[#2563eb] font-semibold hover:bg-[#1d4ed8]">
                <UserPlus size={14} /> Add Driver &amp; Login
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {filteredDrivers.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Driver &amp; Accreditation</TableHead>
                  <TableHead>Driver App Login</TableHead>
                  <TableHead>Shift Schedule</TableHead>
                  <TableHead>Assigned EV</TableHead>
                  <TableHead>Shift Earnings</TableHead>
                  <TableHead>Online</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrivers.map(d => {
                  const linkedUser = driverAccountMap.get(d.id);
                  const accountSuspended = Boolean(d.suspended || d.status === 'suspended' || (linkedUser && linkedUser.isActive === false));
                  const accBadge = getDriverExpiryState(d.accreditationExpiry);
                  const licBadge = getDriverExpiryState(d.licenseExpiry);
                  return (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: d.avatarColor || '#0b1f3a' }}
                          >
                            {d.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-[#0b1f3a]">{d.name}</span>
                              <Badge variant={accountSuspended ? 'destructive' : 'secondary'} className="px-1.5 py-0 text-[10px]">
                                {accountSuspended ? 'Suspended' : (d.badgeLabel || 'Accredited')}
                              </Badge>
                            </div>
                            <div className="text-[11px] font-medium text-slate-500">
                              {d.id} · {d.licenseNo} · Acc: {d.accreditationNo || `BKM-ACC-${String(d.id).replace('DRV-', '')}`}
                            </div>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <Badge variant={licBadge.variant} className="px-1.5 py-0 text-[9.5px]">LIC {licBadge.label}</Badge>
                              <Badge variant={accBadge.variant} className="px-1.5 py-0 text-[9.5px]">ACC {accBadge.label}</Badge>
                            </div>
                            {canManageDrivers && (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openComplianceModal(d)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-[#2563eb] transition hover:bg-[#eff6ff] cursor-pointer"
                                >
                                  <FileCheck2 size={10} /> Docs &amp; Expiry
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateDriver(d.id, { suspended: !accountSuspended })}
                                  className={accountSuspended
                                    ? 'inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer'
                                    : 'inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer'}
                                >
                                  <Ban size={10} /> {accountSuspended ? 'Reactivate' : 'Suspend'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {linkedUser ? (
                          <div className="font-semibold text-[#0b1f3a]">{linkedUser.email}</div>
                        ) : (
                          <div className="font-semibold text-amber-700">No login set yet</div>
                        )}
                        {canManageDrivers && (
                          <button
                            type="button"
                            onClick={() => openCredentialsModal(d, linkedUser)}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#2563eb] transition hover:bg-[#eff6ff] cursor-pointer"
                          >
                            <KeyRound size={11} />
                            <span>{linkedUser ? 'Reset login' : 'Create login'}</span>
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-semibold text-[#0b1f3a] tabular-nums">
                          {d.availableFrom || '05:00'} – {d.availableUntil || '22:00'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">★ {Number(d.rating || 4.9).toFixed(2)}</div>
                        {canManageDrivers && (
                          <button
                            type="button"
                            onClick={() => openShiftModal(d)}
                            className="mt-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-[#2563eb] transition hover:bg-[#eff6ff] cursor-pointer"
                          >
                            <Clock size={11} />
                            <span>Schedule</span>
                          </button>
                        )}
                      </TableCell>
                      <TableCell>
                        <AdminSelect
                          aria-label={`Vehicle for ${d.name}`}
                          value={d.unit || ''}
                          disabled={!canManageDrivers}
                          onChange={e => updateDriver(d.id, { unit: e.target.value || null })}
                          className="h-9 w-36 font-semibold"
                        >
                          <option value="">Unassigned</option>
                          {fleet.map(v => <option key={v.id} value={v.id}>{v.id} ({v.model})</option>)}
                        </AdminSelect>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        <div className="font-bold text-[#0b1f3a]">{peso(d.earnings)}</div>
                        <div className="text-[11px] font-medium text-slate-500">{d.tripsToday} trip{d.tripsToday === 1 ? '' : 's'} today</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch checked={Boolean(d.online)} disabled={!canManageDrivers} onCheckedChange={checked => updateDriverAvailability(d.id, checked)} />
                          <span className="text-xs font-semibold text-slate-600">{d.online ? 'Online' : 'Offline'}</span>
                        </div>
                      </TableCell>
                      <TableCell><StatusBadge status={d.status} /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <AdminEmptyState
              icon={Users}
              title="No drivers match your search"
              description="Try another name, license number, or clear the search box."
              actionLabel="Clear search"
              onAction={() => setQuery('')}
            />
          )}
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

        <Dialog open={Boolean(shiftDriver)} onOpenChange={open => { if (!open) setShiftDriver(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock size={17} className="text-[#2563eb]" /> Schedule Driver Shift · {shiftDriver?.name}
              </DialogTitle>
              <DialogDescription>
                Configure authorized operating shift hours for {shiftDriver?.id} ({shiftDriver?.unit || 'No EV assigned'}).
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveShift} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Shift Start (24h)</Label>
                  <Input type="time" value={shiftFrom} onChange={e => setShiftFrom(e.target.value)} required className="mt-1 font-bold tabular-nums" />
                </div>
                <div>
                  <Label>Shift End (24h)</Label>
                  <Input type="time" value={shiftUntil} onChange={e => setShiftUntil(e.target.value)} required className="mt-1 font-bold tabular-nums" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShiftDriver(null)}>Cancel</Button>
                <Button type="submit">Save Shift Schedule</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={Boolean(compDriver)} onOpenChange={open => { if (!open) setCompDriver(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileCheck2 size={17} className="text-[#2563eb]" /> Driver Accreditation &amp; Expiry · {compDriver?.name}
              </DialogTitle>
              <DialogDescription>
                Update cooperative accreditation number, LTO license expiry, and renewal dates for {compDriver?.id}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSaveCompliance} className="space-y-3 text-xs">
              <div>
                <Label>Cooperative Accreditation No.</Label>
                <Input value={accredNo} onChange={e => setAccredNo(e.target.value)} required className="mt-1 h-9.5 text-xs font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>LTO License Expiry</Label>
                  <Input type="date" value={licExp} onChange={e => setLicExp(e.target.value)} className="mt-1 h-9.5 text-xs" />
                </div>
                <div>
                  <Label>Accreditation Expiry</Label>
                  <Input type="date" value={accredExp} onChange={e => setAccredExp(e.target.value)} className="mt-1 h-9.5 text-xs" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setCompDriver(null)}>Cancel</Button>
                <Button type="submit">Save Document Records</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </Card>
    </div>
  );
}
