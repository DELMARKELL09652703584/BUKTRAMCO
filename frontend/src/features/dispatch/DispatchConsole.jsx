import React from 'react';
import {
  AlertTriangle, Battery, CalendarClock, CarFront, Clock, Download, FileBarChart2, MapPinned,
  Navigation, Phone, PlusCircle, Radio, ShieldCheck, Sparkles, Users, X, XCircle,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, csvEscape, peso, PILOT_LANDMARKS } from '@/lib/utils.js';

export default function DispatchConsole() {
  const {
    fleet, drivers, bookings, chargingStations, rangePolicy, governance, pilotMetrics,
    assignBooking, autoMatchBooking, cancelBooking, createBooking, setRangePolicy, updateGovernance, pushToast,
  } = useApp();

  const queue = bookings.filter(b => ['pending', 'accepted', 'declined', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status));
  const [queueFilter, setQueueFilter] = React.useState('all');
  const visibleQueue = queue.filter(b => {
    if (queueFilter === 'pending') return b.status === 'pending';
    if (queueFilter === 'active') return ['confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status);
    return true;
  });

  const [selectedId, setSelectedId] = React.useState(null);
  const selectedBooking = visibleQueue.find(b => b.id === selectedId)
    || queue.find(b => b.id === selectedId)
    || bookings.find(b => b.id === selectedId)
    || visibleQueue[0]
    || queue[0]
    || bookings[0];

  const [hotlineOpen, setHotlineOpen] = React.useState(false);
  const [hotlinePassenger, setHotlinePassenger] = React.useState('Walk-in passenger');
  const [hotlinePickup, setHotlinePickup] = React.useState('Valencia City Plaza');
  const [hotlineDropoff, setHotlineDropoff] = React.useState('Malaybalay Public Market');
  const [hotlinePayment, setHotlinePayment] = React.useState('Cash');
  const [bookingChannel, setBookingChannel] = React.useState('hotline');
  const [overrideConfirmUnit, setOverrideConfirmUnit] = React.useState(null);
  const [policyOverride, setPolicyOverride] = React.useState(null);
  const policyDraft = policyOverride || rangePolicy;

  function requiredRangeKm(booking) {
    if (!booking) return 0;
    return Math.round(
      Number(booking.distanceKm || 5)
      + Number(policyDraft.pickupEstimateKm || 0)
      + Number(policyDraft.chargingAccessKm || 0)
      + Number(policyDraft.reserveKm || 0),
    );
  }

  const required = requiredRangeKm(selectedBooking);
  const units = fleet.map(v => {
    const isAvail = v.status === 'available';
    const hasRange = v.rangeKm >= required;
    const eligible = isAvail && hasRange;
    const reason = !isAvail
      ? `Unavailable (${v.status})`
      : !hasRange
        ? `Range ${v.rangeKm} km < ${required} km required`
        : `Eligible (+${v.rangeKm - required} km margin)`;
    return { ...v, required, eligible, reason };
  });

  async function handleRangePolicyUpdate(field, rawValue) {
    const val = Math.max(0, Math.min(100, Math.round(Number(rawValue) || 0)));
    const next = { ...policyDraft, [field]: val };
    setPolicyOverride(next);
    await setRangePolicy({ [field]: val });
    setPolicyOverride(null);
  }

  async function submitHotlineBooking(e) {
    e.preventDefault();
    if (!hotlinePassenger.trim() || !hotlinePickup.trim() || !hotlineDropoff.trim()) return;
    if (hotlinePickup.trim().toLowerCase() === hotlineDropoff.trim().toLowerCase()) {
      pushToast('Pickup and drop-off must be different locations.', 'error');
      return;
    }
    const created = await createBooking({
      passenger: hotlinePassenger.trim(),
      pickup: hotlinePickup.trim(),
      dropoff: hotlineDropoff.trim(),
      payment: hotlinePayment,
      channel: bookingChannel,
    });
    if (created) {
      setSelectedId(created.id);
      setHotlineOpen(false);
    }
  }

  async function handleAssign(unitId, allowFallback = false) {
    if (!selectedBooking) return;
    await assignBooking(selectedBooking.id, unitId, {
      manualFallbackOverride: allowFallback,
      overrideNote: allowFallback ? 'Manual dispatch fallback override authorized' : '',
    });
    setOverrideConfirmUnit(null);
  }

  function exportOperationalReport() {
    const columns = ['booking_id', 'channel', 'status', 'passenger', 'pickup', 'dropoff', 'distance_km', 'range_required_km', 'unit', 'driver', 'fare_php', 'payment'];
    const rows = [
      columns,
      ...bookings.map(b => [b.id, b.channel, b.status, b.passenger, b.pickup, b.dropoff, b.distanceKm, b.rangeRequired || '', b.unit || '', b.driver || '', b.fare, b.payment]),
    ];
    const csv = rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `buktramco-dispatch-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('Dispatch operational report exported as CSV.');
  }

  const pendingCount = queue.filter(b => b.status === 'pending').length;
  const activeTripCount = queue.filter(b => ['confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status)).length;
  const availableUnitsCount = fleet.filter(v => v.status === 'available').length;
  const attentionUnitsCount = fleet.filter(v => ['charging', 'low-battery', 'maintenance'].includes(v.status)).length;
  const appCount = bookings.filter(b => b.channel === 'app').length;
  const hotlineCount = bookings.filter(b => b.channel === 'hotline').length;
  const hailCount = bookings.filter(b => b.channel === 'street-hail').length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
      {/* Elevated Dispatch Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-[0_2px_12px_-3px_rgba(15,42,42,0.05)]">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f4ee] px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.14em] text-[#144736]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            WORKSPACE 03 · DISPATCH WEB SYSTEM
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#102924] sm:text-[28px]">
            Dispatch command center
          </h1>
          <p className="mt-1 text-xs text-[#607f76] sm:text-sm">
            Booking queue, manual & automatic matching, EV Range Guard, driver/vehicle monitoring, hotline/street-hail entry & operational reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-950/[0.08] bg-[#f7faf9] px-3 py-2 text-xs font-bold text-[#456a62]">
            <Radio size={14} className={governance.manualDispatchFallback ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Manual fallback</span>
            <Switch
              checked={Boolean(governance.manualDispatchFallback)}
              onCheckedChange={checked => updateGovernance({ manualDispatchFallback: checked })}
              aria-label="Toggle manual dispatch fallback"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => { setBookingChannel('street-hail'); setHotlineOpen(true); }} className="h-9 rounded-xl font-bold">
            <PlusCircle size={14} /> Log street hail
          </Button>
          <Button size="sm" onClick={() => { setBookingChannel('hotline'); setHotlineOpen(true); }} className="h-9 rounded-xl font-bold">
            <Phone size={14} /> New hotline booking
          </Button>
        </div>
      </div>

      {/* Live Dispatch KPI Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Clock} label="Pending queue" value={pendingCount} note="Awaiting response or dispatch" tone="amber" />
        <PortalStatCard icon={Navigation} label="Active rides" value={activeTripCount} note="Confirmed / en route / in progress" tone="sky" />
        <PortalStatCard icon={CarFront} label="Available EVs" value={`${availableUnitsCount} / ${fleet.length}`} note="Ready for corridor assignment" tone="emerald" />
        <PortalStatCard icon={AlertTriangle} label="Charging / hold" value={attentionUnitsCount} note="Charging, low battery or downtime" tone="rose" />
      </div>

      <Tabs defaultValue="console" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="console"><Radio size={14} /> Dispatch & Range Guard</TabsTrigger>
          <TabsTrigger value="drivers"><Users size={14} /> Driver Monitoring ({drivers.length})</TabsTrigger>
          <TabsTrigger value="vehicles"><CarFront size={14} /> Vehicle Monitoring ({fleet.length})</TabsTrigger>
          <TabsTrigger value="reports"><FileBarChart2 size={14} /> Operational Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="console">
          <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
            {/* Booking Queue */}
            <Card>
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-4">
                <div>
                  <CardTitle>Booking queue & management</CardTitle>
                  <CardDescription>Digital app, hotline, and street-hail trips</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: `All (${queue.length})` },
                    { id: 'pending', label: `Pending (${pendingCount})` },
                    { id: 'active', label: `Active (${activeTripCount})` },
                  ].map(f => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => setQueueFilter(f.id)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[10.5px] font-bold transition cursor-pointer',
                        queueFilter === f.id
                          ? 'bg-[#184a3a] text-white shadow-xs'
                          : 'border border-[#dce8e3] bg-white text-[#55756c] hover:bg-[#eff7f3]',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {visibleQueue.length ? visibleQueue.map(b => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setSelectedId(b.id)}
                    className={cn(
                      'w-full rounded-xl border p-4 text-left transition-all cursor-pointer',
                      selectedBooking?.id === b.id
                        ? 'border-[#184a3a] bg-[#f2faf6] ring-1 ring-[#184a3a] shadow-xs'
                        : 'border-[#e1ece8] bg-white hover:border-[#bfd6cd] hover:bg-[#fafdfc]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#12332c]">{b.id}</span>
                          <StatusBadge status={b.status} className="px-2 py-0.5 text-[10px]" />
                          <Badge variant="outline" className="text-[10px] font-bold capitalize">{b.channel}</Badge>
                          {b.offlineBuffered && <Badge variant="warning" className="text-[9px]">Offline synced</Badge>}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#1f423b]">
                          <span>{b.passenger}</span>
                          <span className="text-xs font-medium text-[#6d8c83]">· {b.requestedAt}</span>
                          {b.scheduledAtIso && (
                            <Badge variant="secondary" className="gap-1 text-[9.5px] font-bold text-indigo-800">
                              <CalendarClock size={10} /> {new Date(b.scheduledAtIso).toLocaleDateString('en-PH')}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 text-xs font-medium text-[#4d6d64]">
                          <MapPinned size={13} className="mr-1 -mt-0.5 inline text-[#184a3a]" />
                          {b.pickup} <span className="text-[#8ba69e]">→</span> {b.dropoff}
                        </div>
                        {b.driver && (
                          <div className="mt-1.5 text-xs font-bold text-[#144736]">
                            Driver: {b.driver} ({b.unit}) · Response: {b.driverResponse || 'pending'}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 space-y-1.5 text-right">
                        <div className="text-base font-extrabold text-[#144736] tabular-nums">{peso(b.fare)}</div>
                        <div className="text-[11px] font-semibold text-[#6d8c83] tabular-nums">{b.distanceKm} km · {b.payment}</div>
                        {b.status === 'pending' && (
                          <div className="flex justify-end gap-1 pt-0.5" onClick={e => e.stopPropagation()}>
                            <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(b.id)} className="h-7 rounded-lg px-2.5 text-[10.5px] font-bold">
                              <Sparkles size={11} /> Auto-match
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, 'Cancelled by dispatcher')} className="h-7 rounded-lg px-2 text-[10px] text-rose-700 hover:bg-rose-50">
                              <XCircle size={13} />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <p className="py-10 text-center text-sm text-muted-foreground">No matching bookings in this queue view.</p>
                )}

                <Alert className="rounded-xl">
                  <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
                  <AlertDescription className="text-xs">
                    Use <strong>Auto-match</strong> for nearest spatial + Range Guard matching, or select an eligible unit manually on the right.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* EV Range Guard Assignment + Live Map */}
            <div className="space-y-5">
              <Card>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-4">
                  <div>
                    <CardTitle>
                      Assign EV unit {selectedBooking ? <span className="text-[#1f7a5c]">· {selectedBooking.id}</span> : ''}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {selectedBooking ? (
                        <>
                          Range Guard: Pickup ({policyDraft.pickupEstimateKm} km) + Trip ({selectedBooking.distanceKm} km) + Hub ({policyDraft.chargingAccessKm} km) + Reserve ({policyDraft.reserveKm} km) ={' '}
                          <strong className="text-[#144736]">{required} km required</strong>
                        </>
                      ) : 'Select a booking to evaluate eligible EVs.'}
                    </CardDescription>
                  </div>
                  {selectedBooking?.status === 'pending' && (
                    <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(selectedBooking.id)} className="rounded-xl font-bold">
                      <Sparkles size={13} /> Auto-Match Best EV
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="grid gap-2.5 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 sm:grid-cols-3">
                    <RangeSetting label="Pickup estimate (km)" value={policyDraft.pickupEstimateKm} onChange={v => handleRangePolicyUpdate('pickupEstimateKm', v)} />
                    <RangeSetting label="Charging access (km)" value={policyDraft.chargingAccessKm} onChange={v => handleRangePolicyUpdate('chargingAccessKm', v)} />
                    <RangeSetting label="Safety reserve (km)" value={policyDraft.reserveKm} onChange={v => handleRangePolicyUpdate('reserveKm', v)} />
                  </div>

                  <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                    {units.map(u => {
                      const canAssign = ['pending', 'declined'].includes(selectedBooking?.status) && u.eligible;
                      const canFallback = ['pending', 'declined'].includes(selectedBooking?.status) && !u.eligible && u.status === 'available' && governance.manualDispatchFallback;
                      return (
                        <div key={u.id} className={cn('flex items-center gap-3 rounded-xl border p-3 transition-colors', u.eligible ? 'border-[#d6e8e1] bg-white hover:bg-[#f9fcfb]' : 'border-[#eceeee] bg-[#fafafa] opacity-85')}>
                          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', u.eligible ? 'bg-[#e7f5ee] text-[#184a3a]' : 'bg-slate-100 text-slate-500')}>
                            <CarFront size={18} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-extrabold text-[#12332c]">{u.id}</span>
                              <span className="text-xs font-semibold text-[#607f76]">{u.model} · {u.driver}</span>
                              {u.eligible && (
                                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-700">
                                  +{u.rangeKm - required} km margin
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center gap-2.5 text-[11px] font-medium text-[#607f76]">
                              <span className="inline-flex items-center gap-1 font-bold text-[#144736] tabular-nums">
                                <Battery size={12} /> {u.battery}% · {u.rangeKm} km
                              </span>
                              <Progress
                                value={u.battery}
                                className="h-1.5 w-16"
                                indicatorClassName={u.battery <= 25 ? 'bg-rose-500' : u.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                              />
                              <span className="truncate">{u.location}</span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            {u.eligible ? (
                              <Button size="sm" disabled={!canAssign} onClick={() => handleAssign(u.id)} className="rounded-xl text-xs font-bold">
                                {!['pending', 'declined'].includes(selectedBooking?.status) ? 'Confirmed' : 'Assign EV'}
                              </Button>
                            ) : canFallback ? (
                              <Button size="sm" variant="outline" onClick={() => setOverrideConfirmUnit(u)} className="rounded-xl border-amber-300 text-xs font-bold text-amber-800 hover:bg-amber-50">
                                Fallback assign
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200/70">
                                <X size={12} /> {u.reason.includes('Range') ? 'Range blocked' : u.status}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] font-medium text-[#6d8c83]">
                    <AlertTriangle size={12} className="mr-1 -mt-0.5 inline text-amber-600" />
                    Decision support only; it does not replace the vehicle&apos;s onboard battery management or safety systems.
                  </p>
                </CardContent>
              </Card>

              <CorridorFleetMap
                fleet={fleet}
                chargingStations={chargingStations}
                title="Live fleet & charging hubs (Sayre Hwy corridor)"
                description="Real-time EV units & charging stations"
                rightTag="Valencia · Malaybalay · Maramag"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="drivers">
          <Card>
            <CardHeader>
              <CardTitle>Driver Monitoring</CardTitle>
              <CardDescription>Live shift availability, assigned EV unit, trips completed today, and battery status</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Driver</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Shift</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Battery</TableHead>
                    <TableHead>Trips Today</TableHead>
                    <TableHead>Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drivers.map(d => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="font-extrabold text-[#12332c]">{d.name}</div>
                        <div className="text-[10.5px] font-medium text-[#6d8c83]">{d.licenseNo}</div>
                      </TableCell>
                      <TableCell className="font-extrabold text-[#144736]">{d.unit || 'None'}</TableCell>
                      <TableCell><Badge variant={d.online ? 'success' : 'outline'}>{d.online ? 'Online' : 'Offline'}</Badge></TableCell>
                      <TableCell><StatusBadge status={d.status} /></TableCell>
                      <TableCell className="min-w-[130px]">
                        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                          <span>{d.battery}%</span>
                          <Progress
                            value={d.battery}
                            className="h-1.5 flex-1"
                            indicatorClassName={d.battery <= 25 ? 'bg-rose-500' : d.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="font-bold tabular-nums">{d.tripsToday}</TableCell>
                      <TableCell className="font-bold text-amber-700 tabular-nums">★ {d.rating}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vehicles">
          <Card>
            <CardHeader>
              <CardTitle>Vehicle Monitoring & GPS Positions</CardTitle>
              <CardDescription>Real-time EV fleet telemetry, estimated range, active trips, and location</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    <TableHead>Model / Plate</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead>Battery / Range</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Active Trip</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fleet.map(v => (
                    <TableRow key={v.id}>
                      <TableCell className="font-extrabold text-[#144736]">{v.id}</TableCell>
                      <TableCell>
                        <div className="font-bold text-[#12332c]">{v.model}</div>
                        <div className="text-[10.5px] font-medium text-[#6d8c83]">{v.plate}</div>
                      </TableCell>
                      <TableCell className="font-medium">{v.driver}</TableCell>
                      <TableCell className="min-w-[150px] text-xs">
                        <div className="flex items-center justify-between gap-2 font-bold tabular-nums">
                          <span>{v.battery}%</span>
                          <span className="text-[#144736]">{v.rangeKm} km</span>
                        </div>
                        <Progress
                          value={v.battery}
                          className="mt-1 h-1.5"
                          indicatorClassName={v.battery <= 25 ? 'bg-rose-500' : v.battery <= 45 ? 'bg-amber-500' : 'bg-emerald-500'}
                        />
                      </TableCell>
                      <TableCell className="text-xs">{v.location}</TableCell>
                      <TableCell className="font-mono text-xs font-bold text-[#144736]">{v.tripId || '—'}</TableCell>
                      <TableCell><StatusBadge status={v.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#edf3f0] pb-4">
              <div>
                <CardTitle>Dispatch Operational Reports</CardTitle>
                <CardDescription>Channel mix, pilot SLA metrics, and complete dispatch log export</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={exportOperationalReport} className="rounded-xl font-bold">
                <Download size={14} /> Export Dispatch CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <PortalStatCard label="Total Bookings" value={bookings.length} tone="emerald" />
                <PortalStatCard label="App / Hotline / Street-Hail" value={`${appCount} / ${hotlineCount} / ${hailCount}`} tone="sky" />
                <PortalStatCard label="Mean Acceptance" value={pilotMetrics?.targets?.[0]?.liveValue || '28 sec'} tone="emerald" />
                <PortalStatCard label="Mean Urban Pickup" value={pilotMetrics?.targets?.[1]?.liveValue || '6.2 min'} tone="emerald" />
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead>Range Req</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Fare</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map(b => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs font-extrabold text-[#12332c]">{b.id}</TableCell>
                      <TableCell className="text-xs font-semibold capitalize">{b.channel}</TableCell>
                      <TableCell className="text-xs">{b.pickup} → {b.dropoff}</TableCell>
                      <TableCell className="text-xs tabular-nums">{b.rangeRequired || '—'} km</TableCell>
                      <TableCell className="text-xs font-bold text-[#144736]">{b.unit || '—'}</TableCell>
                      <TableCell className="font-extrabold text-[#144736] tabular-nums">{peso(b.fare)}</TableCell>
                      <TableCell><StatusBadge status={b.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Assisted Hotline / Street-Hail Modal */}
      <Dialog open={hotlineOpen} onOpenChange={setHotlineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{bookingChannel === 'street-hail' ? 'Log a street hail' : 'New hotline request'}</DialogTitle>
            <DialogDescription>Create a booking record for a telephone caller or walk-in passenger.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitHotlineBooking} className="space-y-3">
            <div>
              <Label>Booking channel</Label>
              <select value={bookingChannel} onChange={e => setBookingChannel(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm font-semibold">
                <option value="hotline">Hotline call</option>
                <option value="street-hail">Street hail</option>
              </select>
            </div>
            <div><Label>Passenger name</Label><Input required value={hotlinePassenger} onChange={e => setHotlinePassenger(e.target.value)} className="mt-1" /></div>
            <div><Label>Pickup location</Label><Input list="dispatch-landmarks" required value={hotlinePickup} onChange={e => setHotlinePickup(e.target.value)} className="mt-1" /></div>
            <div><Label>Drop-off location</Label><Input list="dispatch-landmarks" required value={hotlineDropoff} onChange={e => setHotlineDropoff(e.target.value)} className="mt-1" /></div>
            <datalist id="dispatch-landmarks">{PILOT_LANDMARKS.map(l => <option key={l.name} value={l.name} />)}</datalist>
            <div>
              <Label>Payment method</Label>
              <select value={hotlinePayment} onChange={e => setHotlinePayment(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm font-semibold">
                <option value="Cash">Cash</option>
                <option value="QR Ph">QR Ph</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setHotlineOpen(false)}>Cancel</Button>
              <Button type="submit">Add to dispatch queue</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manual Fallback Override Confirm Modal */}
      <Dialog open={Boolean(overrideConfirmUnit)} onOpenChange={open => !open && setOverrideConfirmUnit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Manual Dispatch Fallback Override</DialogTitle>
            <DialogDescription>
              {overrideConfirmUnit?.id} failed automated EV Range Guard ({overrideConfirmUnit?.reason}). Proceeding logs an audit record under manual fallback mode.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOverrideConfirmUnit(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleAssign(overrideConfirmUnit.id, true)}>Authorize manual override</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RangeSetting({ label, value, onChange }) {
  return (
    <label className="block text-[10.5px] font-bold text-[#527369]">
      {label}
      <Input
        type="number"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="mt-1 h-9 text-sm font-extrabold text-[#144736] tabular-nums"
      />
    </label>
  );
}
