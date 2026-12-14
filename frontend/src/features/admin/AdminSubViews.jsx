import React from 'react';
import {
  BatteryCharging, CheckCircle2, DatabaseBackup, Download, MapPin, Plus, ShieldCheck, Sparkles, Upload, UserPlus, Wrench, XCircle,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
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

export function BookingsTripsView() {
  const { bookings, bookingStatusHistory, bookingSchedules, autoMatchBooking, cancelBooking } = useApp();
  const [channelFilter, setChannelFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [inspectBooking, setInspectBooking] = React.useState(null);

  const filtered = bookings.filter(b => {
    const matchChannel = channelFilter === 'all' || b.channel === channelFilter;
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchText = `${b.id} ${b.passenger} ${b.pickup} ${b.dropoff} ${b.driver || ''} ${b.unit || ''}`.toLowerCase().includes(query.toLowerCase());
    return matchChannel && matchStatus && matchText;
  });

  const pendingCount = bookings.filter(b => b.status === 'pending').length;
  const confirmedCount = bookings.filter(b => ['accepted', 'confirmed'].includes(b.status)).length;
  const activeCount = bookings.filter(b => ['driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
  const declinedCancelledCount = bookings.filter(b => ['declined', 'cancelled'].includes(b.status)).length;

  const inspectedHistory = inspectBooking
    ? bookingStatusHistory.filter(h => h.bookingId === inspectBooking.id)
    : [];
  const inspectedSchedule = inspectBooking
    ? bookingSchedules.find(s => s.bookingId === inspectBooking.id)
    : null;

  return (
    <div className="space-y-4">
      {/* Image 6 Ride Requests KPI counters */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold text-amber-700">Pending Driver Response</div>
          <div className="mt-1 text-3xl font-extrabold text-amber-600">{pendingCount}</div>
        </div>
        <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold text-emerald-700">Accepted / Confirmed</div>
          <div className="mt-1 text-3xl font-extrabold text-emerald-700">{confirmedCount}</div>
        </div>
        <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold text-sky-700">En Route / Arrived / In Progress</div>
          <div className="mt-1 text-3xl font-extrabold text-sky-700">{activeCount}</div>
        </div>
        <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold text-rose-700">Declined / Cancelled</div>
          <div className="mt-1 text-3xl font-extrabold text-rose-600">{declinedCancelledCount}</div>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Centralized Booking Process Monitoring</CardTitle>
            <CardDescription>Full booking visibility: passenger, selected driver, vehicle, pickup, destination, schedule, status, driver response, payment & timestamp</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search ID, passenger, driver..." className="h-9 w-48 text-xs" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs font-semibold text-[#315d47]">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Declined</option>
              <option value="driver-en-route">Driver En Route</option>
              <option value="arrived">Arrived</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={channelFilter} onChange={e => setChannelFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs font-semibold text-[#315d47]">
              <option value="all">All channels</option>
              <option value="app">App booking</option>
              <option value="hotline">Hotline</option>
              <option value="street-hail">Street hail</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Passenger</TableHead>
                <TableHead>Selected Driver</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Booking Status</TableHead>
                <TableHead>Driver Response</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(b => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="font-bold text-[#184a3a]">{b.passenger}</div>
                    <div className="text-[10px] text-muted-foreground">{b.id} · {b.channel}</div>
                  </TableCell>
                  <TableCell className="text-xs font-semibold">{b.driver || 'Unassigned'}</TableCell>
                  <TableCell className="text-xs">
                    {b.unit ? (
                      <>
                        <strong>{b.unit}</strong>
                        <div className="text-[10px] text-muted-foreground">{b.vehiclePlate || b.vehicleModel || ''}</div>
                      </>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">{b.pickup}</TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">{b.dropoff}</TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {b.scheduledAtIso ? (
                      <span className="font-semibold text-indigo-700">{new Date(b.scheduledAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    ) : 'Now'}
                  </TableCell>
                  <TableCell><StatusBadge status={b.status} /></TableCell>
                  <TableCell>
                    <StatusBadge status={b.driverResponse || 'pending'} className="px-2 py-0.5 text-[10px]" />
                  </TableCell>
                  <TableCell className="text-xs font-semibold">
                    {b.payment}
                    <div className="text-[10px] text-muted-foreground">{peso(b.fare)}</div>
                  </TableCell>
                  <TableCell className="text-[11px] whitespace-nowrap text-muted-foreground">
                    {b.requestedAtIso ? new Date(b.requestedAtIso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : b.requestedAt}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="outline" onClick={() => setInspectBooking(b)} className="h-7 px-2 text-[10px]">
                        History
                      </Button>
                      {['pending', 'declined'].includes(b.status) && (
                        <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(b.id)} className="h-7 px-2 text-[10px]">
                          <Sparkles size={11} />
                        </Button>
                      )}
                      {['pending', 'accepted', 'confirmed', 'declined'].includes(b.status) && (
                        <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, 'Cancelled by admin')} className="h-7 px-2 text-[10px] text-rose-700">
                          <XCircle size={12} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Booking Status History & Schedule Reservation Modal */}
      <Dialog open={Boolean(inspectBooking)} onOpenChange={open => !open && setInspectBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Booking Process Audit · {inspectBooking?.id}</DialogTitle>
            <DialogDescription>
              {inspectBooking?.passenger} · {inspectBooking?.pickup} → {inspectBooking?.dropoff}
            </DialogDescription>
          </DialogHeader>
          {inspectedSchedule && (
            <div className="rounded-xl border border-emerald-200 bg-[#eff8f4] p-3 text-xs">
              <div className="font-bold text-[#184a3a]">Reserved Schedule Slot ({inspectedSchedule.scheduleStatus})</div>
              <div className="mt-1">
                {new Date(inspectedSchedule.scheduledStart).toLocaleString('en-PH')} — {new Date(inspectedSchedule.scheduledEnd).toLocaleTimeString('en-PH')} ({inspectedSchedule.vehicleId})
              </div>
            </div>
          )}
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {inspectedHistory.length ? inspectedHistory.map(h => (
              <div key={h.id} className="rounded-xl border border-border bg-[#f9fbfa] p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#183a35]">
                    {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{new Date(h.changedAt).toLocaleTimeString('en-PH')}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted-foreground">{h.note} ({h.changedByRole})</div>
              </div>
            )) : <p className="text-xs text-muted-foreground">No status transition logs recorded yet.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function VehiclesView() {
  const { fleet, drivers, createVehicle, updateVehicle } = useApp();
  const [addOpen, setAddOpen] = React.useState(false);
  const [plate, setPlate] = React.useState('');
  const [model, setModel] = React.useState('BYD Dolphin');
  const [zone, setZone] = React.useState('Valencia');
  const [ltfrbCaseNo, setLtfrbCaseNo] = React.useState('RX-2026-0109');

  async function handleAdd(e) {
    e.preventDefault();
    const res = await createVehicle({ plate, model, zone, ltfrbCaseNo });
    if (res) {
      setPlate('');
      setAddOpen(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Vehicle & Fleet Management</CardTitle>
            <CardDescription>Vehicle records, driver assignment, battery range, and LTFRB Region X permit tracking</CardDescription>
          </div>
          <Button size="sm" onClick={() => setAddOpen(true)}><Plus size={14} /> Add EV unit</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Model / Plate</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Battery & Range</TableHead>
                <TableHead>LTFRB Case / Status</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fleet.map(v => (
                <TableRow key={v.id}>
                  <TableCell className="font-bold text-[#184a3a]">{v.id}</TableCell>
                  <TableCell>
                    <div className="font-semibold">{v.model}</div>
                    <div className="text-xs text-muted-foreground">{v.plate} · {v.zone}</div>
                  </TableCell>
                  <TableCell>
                    <select
                      aria-label={`Assign driver for ${v.id}`}
                      value={v.driverId || ''}
                      onChange={e => updateVehicle(v.id, { driverId: e.target.value || null })}
                      className="h-8 rounded-lg border border-input bg-white px-2 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </TableCell>
                  <TableCell className="text-xs">
                    <strong>{v.battery}%</strong> · {v.rangeKm} km
                    <div className="text-[10px] text-muted-foreground">{v.location}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-semibold">{v.ltfrbCaseNo}</div>
                    <div className="text-[10px] text-amber-700">{v.franchiseStatus}</div>
                  </TableCell>
                  <TableCell><StatusBadge status={v.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register EV Taxi Unit</DialogTitle>
            <DialogDescription>Add an authorized electric vehicle to the BUKTRAMCO cooperative fleet.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div><Label>Plate number</Label><Input value={plate} onChange={e => setPlate(e.target.value)} placeholder="BKM 1009" className="mt-1" required /></div>
            <div><Label>Model</Label><Input value={model} onChange={e => setModel(e.target.value)} className="mt-1" required /></div>
            <div><Label>Primary zone</Label><Input value={zone} onChange={e => setZone(e.target.value)} className="mt-1" required /></div>
            <div><Label>LTFRB Region X case no.</Label><Input value={ltfrbCaseNo} onChange={e => setLtfrbCaseNo(e.target.value)} className="mt-1" required /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit">Save vehicle</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function DriversView() {
  const { drivers, fleet, createDriver, updateDriver, updateDriverAvailability } = useApp();
  const [addOpen, setAddOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [licenseNo, setLicenseNo] = React.useState('K02-24-');
  const [phone, setPhone] = React.useState('');
  const [unit, setUnit] = React.useState('');

  async function handleAdd(e) {
    e.preventDefault();
    const created = await createDriver({ name, licenseNo, phone, unit: unit || null });
    if (created) {
      setName('');
      setPhone('');
      setAddOpen(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Driver Management & Roster</CardTitle>
          <CardDescription>Licensed cooperative drivers, EV unit assignments, shift status, and collections</CardDescription>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}><UserPlus size={14} /> Add driver</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Driver</TableHead>
              <TableHead>License / Masked Phone</TableHead>
              <TableHead>Assigned EV</TableHead>
              <TableHead>Trips Today</TableHead>
              <TableHead>Earnings</TableHead>
              <TableHead>Shift Online</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map(d => (
              <TableRow key={d.id}>
                <TableCell className="font-semibold">{d.name}<div className="text-[10px] text-muted-foreground">{d.id}</div></TableCell>
                <TableCell className="text-xs">{d.licenseNo}<div className="text-[10px] text-muted-foreground">{d.phoneMasked}</div></TableCell>
                <TableCell>
                  <select
                    aria-label={`Vehicle for ${d.name}`}
                    value={d.unit || ''}
                    onChange={e => updateDriver(d.id, { unit: e.target.value || null })}
                    className="h-8 rounded-lg border border-input bg-white px-2 text-xs font-bold text-[#184a3a]"
                  >
                    <option value="">Unassigned</option>
                    {fleet.map(v => <option key={v.id} value={v.id}>{v.id}</option>)}
                  </select>
                </TableCell>
                <TableCell>{d.tripsToday}</TableCell>
                <TableCell className="font-semibold">{peso(d.earnings)}</TableCell>
                <TableCell>
                  <Switch checked={Boolean(d.online)} onCheckedChange={checked => updateDriverAvailability(d.id, checked)} />
                </TableCell>
                <TableCell><StatusBadge status={d.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register Cooperative Driver</DialogTitle>
            <DialogDescription>Add a licensed BUKTRAMCO driver and optionally assign an EV unit.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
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
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit">Add driver</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function UsersAndDispatchersView({ filterRole = null, title = 'User & Dispatcher Management' }) {
  const { users, drivers, createUser, updateUser } = useApp();
  const [roleFilter, setRoleFilter] = React.useState(filterRole || 'all');
  const [addOpen, setAddOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState(filterRole || 'dispatch');
  const [phone, setPhone] = React.useState('');
  const [driverId, setDriverId] = React.useState('');

  const effectiveFilter = filterRole || roleFilter;
  const visible = users.filter(u => effectiveFilter === 'all' || u.role === effectiveFilter);

  async function handleCreate(e) {
    e.preventDefault();
    const res = await createUser({ fullName, email, role, phone, driverId: role === 'driver' ? driverId : null });
    if (res) {
      setFullName('');
      setEmail('');
      setPhone('');
      setAddOpen(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Create and manage authenticated RBAC accounts for Dispatchers, Finance, Management, Drivers, and Passengers</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!filterRole && (
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="h-9 rounded-xl border border-input bg-white px-3 text-xs font-semibold">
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
                <TableCell className="font-semibold">{u.fullName}<div className="text-[10px] text-muted-foreground">{u.id}</div></TableCell>
                <TableCell className="text-xs">{u.email}</TableCell>
                <TableCell>
                  <select
                    value={u.role}
                    onChange={e => updateUser(u.id, { role: e.target.value })}
                    className="h-8 rounded-lg border border-input bg-white px-2 text-xs font-semibold capitalize"
                  >
                    {['super_admin', 'management', 'dispatch', 'finance', 'driver', 'passenger'].map(r => (
                      <option key={r} value={r}>{r.replace('_', ' ')}</option>
                    ))}
                  </select>
                </TableCell>
                <TableCell className="text-xs">{u.phoneMasked || '—'}</TableCell>
                <TableCell>
                  <Switch checked={u.isActive !== false} onCheckedChange={checked => updateUser(u.id, { isActive: checked })} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create RBAC User Account</DialogTitle>
            <DialogDescription>New accounts use password <code>buktramco2026</code> by default unless set below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div><Label>Full name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} required className="mt-1" /></div>
            <div><Label>Email</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1" /></div>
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
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit">Create user</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function EvChargingView() {
  const {
    fleet, chargingStations, chargingSessions, downtimeRecords,
    startChargingSession, completeChargingSession, logDowntime, resolveDowntime,
  } = useApp();
  const [vehicleId, setVehicleId] = React.useState('EV-08');
  const [stationId, setStationId] = React.useState('CHG-01');
  const [dtVehicleId, setDtVehicleId] = React.useState('EV-07');
  const [dtReason, setDtReason] = React.useState('maintenance');
  const [dtNotes, setDtNotes] = React.useState('');

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {chargingStations.map(st => (
          <Card key={st.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-bold text-[#183a35]">{st.name}</div>
                <StatusBadge status={st.status} className="px-2 py-0.5 text-[9px]" />
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{st.municipality} · {st.chargerType} ({st.powerKw} kW)</div>
              <div className="mt-3 text-sm font-extrabold text-[#184a3a]">{st.availableBays} / {st.totalBays} bays available</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><BatteryCharging size={18} /> Charging sessions (Slide 7)</CardTitle>
            <CardDescription>Coordinate EV charging stops and update battery state</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2 rounded-xl bg-[#f7fbf9] p-3">
              <select value={vehicleId} onChange={e => setVehicleId(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2 text-xs">
                {fleet.filter(v => !v.tripId && v.status !== 'charging').map(v => <option key={v.id} value={v.id}>{v.id} ({v.battery}%)</option>)}
              </select>
              <select value={stationId} onChange={e => setStationId(e.target.value)} className="h-9 flex-1 rounded-lg border border-input bg-white px-2 text-xs">
                {chargingStations.filter(s => s.status !== 'maintenance').map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <Button size="sm" onClick={() => startChargingSession({ vehicleId, stationId })}>Start charge</Button>
            </div>
            <div className="divide-y divide-[#edf1ee]">
              {chargingSessions.map(cs => (
                <div key={cs.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-bold text-[#183a35]">{cs.vehicleId} @ {cs.stationName}</div>
                    <div className="text-muted-foreground">Start: {cs.startBatteryPct}% {cs.endBatteryPct ? `→ End: ${cs.endBatteryPct}%` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={cs.status} className="px-2 py-0.5 text-[9px]" />
                    {cs.status === 'charging' && (
                      <Button size="sm" variant="outline" onClick={() => completeChargingSession(cs.id, { endBatteryPct: 90 })}>
                        Finish (90%)
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Wrench size={18} /> Downtime records (Slide 7)</CardTitle>
            <CardDescription>Track charging holds, maintenance, and LTFRB inspections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={e => { e.preventDefault(); if (!dtNotes.trim()) return; logDowntime({ vehicleId: dtVehicleId, reason: dtReason, notes: dtNotes }); setDtNotes(''); }}
              className="flex flex-wrap gap-2 rounded-xl bg-[#f7fbf9] p-3"
            >
              <select value={dtVehicleId} onChange={e => setDtVehicleId(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2 text-xs">
                {fleet.map(v => <option key={v.id} value={v.id}>{v.id}</option>)}
              </select>
              <select value={dtReason} onChange={e => setDtReason(e.target.value)} className="h-9 rounded-lg border border-input bg-white px-2 text-xs">
                <option value="maintenance">Maintenance</option>
                <option value="inspection">Inspection</option>
                <option value="low-battery">Low battery</option>
              </select>
              <Input value={dtNotes} onChange={e => setDtNotes(e.target.value)} placeholder="Downtime reason..." className="h-9 flex-1 text-xs" />
              <Button type="submit" size="sm">Log</Button>
            </form>
            <div className="divide-y divide-[#edf1ee]">
              {downtimeRecords.map(dt => (
                <div key={dt.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <div className="font-bold text-[#183a35]">{dt.vehicleId} · <span className="capitalize">{dt.reason}</span></div>
                    <div className="text-muted-foreground">{dt.notes}</div>
                  </div>
                  {dt.resolvedAt ? (
                    <Badge variant="success" className="text-[9px]">Resolved</Badge>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => resolveDowntime(dt.id)}>Resolve</Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ServiceAreasView() {
  const { serviceAreas, discountPolicies, updateServiceArea, createDiscountPolicy, updateDiscountPolicy } = useApp();
  const [discName, setDiscName] = React.useState('');
  const [discPct, setDiscPct] = React.useState('15');

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MapPin size={18} /> Service Coverage & Fare Tariffs (Slide 3 & Slide 10)</CardTitle>
          <CardDescription>Initial pilot: Valencia City & Malaybalay City. Edit flagdown/per-km tariffs and confirm LTFRB Region X authority.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Municipality</TableHead>
                <TableHead>Coverage Stage</TableHead>
                <TableHead>Base Flagdown (₱)</TableHead>
                <TableHead>Per km (₱)</TableHead>
                <TableHead>LTFRB Region X</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {serviceAreas.map(area => (
                <TableRow key={area.id}>
                  <TableCell>
                    <div className="font-bold text-[#183a35]">{area.municipality}</div>
                    <div className="text-[11px] text-muted-foreground">{area.authorityNote}</div>
                  </TableCell>
                  <TableCell><StatusBadge status={area.authorityStatus} /></TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="20"
                      className="h-8 w-20 text-xs font-semibold"
                      defaultValue={area.baseFarePhp}
                      onBlur={e => Number(e.target.value) !== area.baseFarePhp && updateServiceArea(area.id, { baseFarePhp: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="5"
                      className="h-8 w-20 text-xs font-semibold"
                      defaultValue={area.perKmPhp}
                      onBlur={e => Number(e.target.value) !== area.perKmPhp && updateServiceArea(area.id, { perKmPhp: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch checked={Boolean(area.ltfrbConfirmed)} onCheckedChange={checked => updateServiceArea(area.id, { ltfrbConfirmed: checked })} />
                      <span className="text-xs">{area.ltfrbConfirmed ? 'Confirmed' : 'Pending'}</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Authorized Discount Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Authorized Discount Policies</CardTitle>
          <CardDescription>Configure cooperative discount rules validated during trip settlement</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={e => { e.preventDefault(); if (!discName.trim()) return; createDiscountPolicy({ name: discName, discountPct: Number(discPct) }); setDiscName(''); }}
            className="flex flex-wrap gap-2 rounded-xl bg-[#f7fbf9] p-3"
          >
            <Input value={discName} onChange={e => setDiscName(e.target.value)} placeholder="New policy (e.g. Solo Parent / Promo)" className="h-9 flex-1 text-xs" />
            <Input type="number" min="1" max="100" value={discPct} onChange={e => setDiscPct(e.target.value)} className="h-9 w-24 text-xs" />
            <Button type="submit" size="sm"><Plus size={14} /> Add discount</Button>
          </form>
          <div className="divide-y divide-[#edf1ee]">
            {discountPolicies.map(d => (
              <div key={d.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <div className="font-bold text-[#183a35]">{d.name}</div>
                  <div className="text-muted-foreground">{d.discountPct}% discount · {d.requiresIdCheck ? 'Requires ID verification on board' : 'No ID required'}</div>
                </div>
                <Switch checked={d.isActive} onCheckedChange={checked => updateDiscountPolicy(d.id, { isActive: checked })} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function PassengersView() {
  const { bookings, governance } = useApp();
  const byPassenger = Object.values(bookings.reduce((acc, b) => {
    const key = b.passenger || 'Passenger';
    if (!acc[key]) acc[key] = { name: key, phone: b.passengerPhoneMasked || '+63 *** *** ****', trips: 0, total: 0, lastRoute: `${b.pickup} → ${b.dropoff}` };
    acc[key].trips += 1;
    acc[key].total += Number(b.fare || 0);
    return acc;
  }, {}));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Passenger directory (RA 10173 privacy-masked)</CardTitle>
        <CardDescription>Limited PII collection enforced; DPO contact: {governance.ra10173DpoContact}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Passenger</TableHead>
              <TableHead>Masked Contact</TableHead>
              <TableHead>Trips</TableHead>
              <TableHead>Total Fares</TableHead>
              <TableHead>Latest Route</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {byPassenger.map(p => (
              <TableRow key={p.name}>
                <TableCell className="font-semibold">{p.name}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.phone}</TableCell>
                <TableCell>{p.trips}</TableCell>
                <TableCell className="font-semibold">{peso(p.total)}</TableCell>
                <TableCell className="text-xs">{p.lastRoute}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function BackupAndSystemView() {
  const {
    storageMode, wsConnected, wsStats, cacheStats, governance, updateGovernance, exportBackup, restoreBackup, pushToast,
  } = useApp();

  function handleRestoreUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await restoreBackup(parsed);
      } catch {
        pushToast('Invalid backup JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><DatabaseBackup size={18} /> Database Backup & Recovery (Central Backend)</CardTitle>
          <CardDescription>Export full SHA-256 verified JSON state snapshot or restore from a previous backup</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button onClick={exportBackup}><Download size={14} /> Download Verified Backup Snapshot</Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-input bg-white px-4 text-sm font-semibold text-[#2f5f55] shadow-sm hover:bg-secondary">
            <Upload size={14} /> Restore from Snapshot JSON
            <input type="file" accept="application/json" onChange={handleRestoreUpload} className="hidden" />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Central Backend Infrastructure Status</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl border border-border bg-[#f9fbfa] p-3">
            <div className="font-bold text-[#183a35]">Database & PostGIS</div>
            <div className="mt-1 text-muted-foreground">{storageMode === 'supabase' ? 'Supabase PostgreSQL + PostGIS' : 'Local Store (PostGIS SQL ready)'}</div>
          </div>
          <div className="rounded-xl border border-border bg-[#f9fbfa] p-3">
            <div className="font-bold text-[#183a35]">WebSockets (/ws)</div>
            <div className="mt-1 text-muted-foreground">{wsConnected ? `Connected (${wsStats.connectedClients} clients)` : 'Connecting...'}</div>
          </div>
          <div className="rounded-xl border border-border bg-[#f9fbfa] p-3">
            <div className="font-bold text-[#183a35]">Redis Telemetry Cache</div>
            <div className="mt-1 text-muted-foreground">{cacheStats.mode} ({cacheStats.activeKeys} cached keys)</div>
          </div>
          <div className="rounded-xl border border-border bg-[#f9fbfa] p-3">
            <div className="font-bold text-[#183a35]">Maps & Notifications</div>
            <div className="mt-1 text-muted-foreground">Bukidnon Corridor + OSRM/FCM hooks</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">System Governance Settings</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <div>
              <div className="font-bold text-[#183a35]">LTFRB Region X Confirmed</div>
              <div className="text-muted-foreground">Regulatory operating authority validated</div>
            </div>
            <Switch checked={Boolean(governance.ltfrbRegionXConfirmed)} onCheckedChange={c => updateGovernance({ ltfrbRegionXConfirmed: c })} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <div>
              <div className="font-bold text-[#183a35]">Manual Dispatch Fallback</div>
              <div className="text-muted-foreground">Allow documented offline/radio assignment overrides</div>
            </div>
            <Switch checked={Boolean(governance.manualDispatchFallback)} onCheckedChange={c => updateGovernance({ manualDispatchFallback: c })} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function GovernanceRoadmapView() {
  const { governance, auditLogs, updateGovernance } = useApp();
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck size={18} /> Governance, compliance & continuity (Slide 10)</CardTitle>
          <CardDescription>Operational controls built into the cooperative architecture</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-border bg-[#f9fbfa] p-4 text-xs">
            <div className="font-bold text-[#183a35]">Regulatory validation (LTFRB Region X)</div>
            <p className="text-muted-foreground">Authorized vehicles, meter fares, applicable discounts and LTFRB Region X confirmation.</p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-semibold">LTFRB Region X authority confirmed</span>
              <Switch checked={Boolean(governance.ltfrbRegionXConfirmed)} onCheckedChange={c => updateGovernance({ ltfrbRegionXConfirmed: c })} />
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-border bg-[#f9fbfa] p-4 text-xs">
            <div className="font-bold text-[#183a35]">Connectivity resilience & Privacy (RA 10173)</div>
            <p className="text-muted-foreground">Offline buffering/sync enabled. Masked contact projection active. DPO: {governance.ra10173DpoContact}</p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-semibold">Manual dispatch fallback enabled</span>
              <Switch checked={Boolean(governance.manualDispatchFallback)} onCheckedChange={c => updateGovernance({ manualDispatchFallback: c })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Controlled path to production (~12+ weeks · Slide 11)</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-5">
            {[
              ['WKS 1–2', 'Discovery', 'Rules & data'],
              ['WKS 3–6', 'Engineering', 'Apps & API'],
              ['WK 7', 'Testing', 'UAT & training'],
              ['WK 8+', 'Live pilot', '30 days'],
              ['AFTER', 'Decision', 'Roll out'],
            ].map(([wk, title, sub]) => (
              <div key={title} className="rounded-xl border border-border bg-[#f7fbf9] p-2.5 text-center">
                <div className="text-[9px] font-bold text-primary">{wk}</div>
                <div className="mt-1 text-xs font-bold text-[#183a35]">{title}</div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">{sub}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Board action items (Slide 14)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[#355a53]">
            {[
              '01 Designate a cooperative project representative (validate workflows, fares & regulatory rules)',
              '02 Agree on pilot scope and commercial model (3–5 units, personnel, responsibilities)',
              '03 Approve Statement of Work and pilot MOA (deliverables, acceptance criteria, data rights)',
              '04 Review pilot results before expansion',
            ].map(item => (
              <div key={item} className="flex items-start gap-2 rounded-lg bg-[#f7fbf9] px-3 py-2">
                <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Immutable audit log (Slide 9 & 10)</CardTitle>
          <CardDescription>Server-recorded actions across auth, dispatch Range Guard, trips, payments, and governance</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.slice(0, 15).map(log => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs whitespace-nowrap">{new Date(log.createdAt).toLocaleTimeString('en-PH')}</TableCell>
                  <TableCell className="text-xs font-semibold">{log.actorName} <span className="text-muted-foreground">({log.actorRole})</span></TableCell>
                  <TableCell><Badge variant="outline">{log.action}</Badge></TableCell>
                  <TableCell className="text-xs font-bold">{log.entityId || log.entityType}</TableCell>
                  <TableCell className="max-w-[260px] truncate text-[11px] text-muted-foreground">{JSON.stringify(log.details)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Alert>
        <AlertDescription className="text-xs">
          Board authorization items and regulatory validations shown here track cooperative governance readiness; they do not substitute for signed MOA or LTFRB Region X approval.
        </AlertDescription>
      </Alert>
    </div>
  );
}
