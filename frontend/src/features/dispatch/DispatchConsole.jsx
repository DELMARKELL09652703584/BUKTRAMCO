import React from 'react';
import {
  AlertTriangle, Battery, BatteryCharging, CarFront, Download, FileBarChart2, MapPinned, Phone, Radio, ShieldCheck, Sparkles, Users, X, XCircle,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import { cn, csvEscape, peso, PILOT_LANDMARKS } from '@/lib/utils.js';

export default function DispatchConsole() {
  const {
    fleet, drivers, bookings, chargingStations, rangePolicy, governance, pilotMetrics,
    assignBooking, autoMatchBooking, cancelBooking, createBooking, setRangePolicy, updateGovernance, pushToast,
  } = useApp();

  const queue = bookings.filter(b => ['pending', 'accepted', 'declined', 'confirmed', 'driver-en-route', 'arrived', 'in-progress'].includes(b.status));
  const [selectedId, setSelectedId] = React.useState(null);
  const selectedBooking = queue.find(b => b.id === selectedId) || bookings.find(b => b.id === selectedId) || queue[0] || bookings[0];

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

  const appCount = bookings.filter(b => b.channel === 'app').length;
  const hotlineCount = bookings.filter(b => b.channel === 'hotline').length;
  const hailCount = bookings.filter(b => b.channel === 'street-hail').length;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.2em] text-[#7e9892]">WORKSPACE 03 · DISPATCH WEB SYSTEM</div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#163a35] sm:text-4xl">Dispatch command center</h1>
          <p className="mt-1 text-[15px] text-[#6a8580]">
            Booking queue, manual & automatic matching, EV Range Guard, driver/vehicle monitoring, hotline/street-hail entry & operational reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-[#456a62]">
            <Radio size={14} className={governance.manualDispatchFallback ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Manual fallback</span>
            <Switch
              checked={Boolean(governance.manualDispatchFallback)}
              onCheckedChange={checked => updateGovernance({ manualDispatchFallback: checked })}
              aria-label="Toggle manual dispatch fallback"
            />
          </div>
          <Button variant="outline" onClick={() => { setBookingChannel('street-hail'); setHotlineOpen(true); }}>
            Log street hail
          </Button>
          <Button onClick={() => { setBookingChannel('hotline'); setHotlineOpen(true); }}>
            <Phone size={15} /> New hotline booking
          </Button>
        </div>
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
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Booking queue & management</CardTitle>
                  <CardDescription>Digital app, hotline, and street-hail trips</CardDescription>
                </div>
                <Badge variant="warning">{queue.filter(b => b.status === 'pending').length} pending</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {queue.length ? queue.map(b => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setSelectedId(b.id)}
                    className={cn(
                      'w-full rounded-xl border p-4 text-left transition-all cursor-pointer',
                      selectedBooking?.id === b.id ? 'border-[#184a3a] bg-[#f3faf7] ring-1 ring-[#184a3a]' : 'border-[#e1ece8] bg-white hover:bg-[#fbfefd]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#184a3a]">{b.id}</span>
                          <StatusBadge status={b.status} className="px-2 py-0.5 text-[10px]" />
                          <Badge variant="outline" className="text-[10px] capitalize">{b.channel}</Badge>
                          {b.offlineBuffered && <Badge variant="warning" className="text-[9px]">Offline synced</Badge>}
                        </div>
                        <div className="mt-1 text-sm font-medium text-[#294a44]">
                          {b.passenger} <span className="text-[#7a9490]">· {b.requestedAt}</span>
                          {b.scheduledAtIso && <Badge variant="secondary" className="ml-2 text-[9px]">Sched: {new Date(b.scheduledAtIso).toLocaleDateString('en-PH')}</Badge>}
                        </div>
                        <div className="mt-1 text-sm text-[#5e7a74]">
                          <MapPinned size={13} className="mr-1 -mt-0.5 inline" />
                          {b.pickup} <span className="text-[#9ab0aa]">→</span> {b.dropoff}
                        </div>
                        {b.driver && (
                          <div className="mt-1 text-xs font-semibold text-[#2f7a5f]">
                            Driver: {b.driver} ({b.unit}) · Response: {b.driverResponse || 'pending'}
                          </div>
                        )}
                      </div>
                      <div className="text-right space-y-1.5">
                        <div className="font-bold text-[#1f4a40]">{peso(b.fare)}</div>
                        <div className="text-[11px] text-[#6f8a84]">{b.distanceKm} km · {b.payment}</div>
                        {b.status === 'pending' && (
                          <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
                            <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(b.id)} className="h-7 px-2 text-[10px]">
                              <Sparkles size={11} /> Auto-match
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => cancelBooking(b.id, 'Cancelled by dispatcher')} className="h-7 px-2 text-[10px] text-rose-700">
                              <XCircle size={12} />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">No active bookings in queue.</p>
                )}

                <Alert>
                  <ShieldCheck className="h-4 w-4 text-[#2f7a5f]" />
                  <AlertDescription className="text-xs">
                    Use <strong>Auto-match</strong> for nearest spatial + Range Guard matching, or select any eligible unit manually on the right.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* EV Range Guard Assignment + Live Map */}
            <div className="space-y-5">
              <Card>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle>
                      Assign EV unit {selectedBooking ? <span className="text-[#5f8a7f]">· {selectedBooking.id}</span> : ''}
                    </CardTitle>
                    <CardDescription>
                      {selectedBooking ? (
                        <>
                          EV Range Guard: Pickup ({policyDraft.pickupEstimateKm} km) + Trip ({selectedBooking.distanceKm} km) + Charging Access ({policyDraft.chargingAccessKm} km) + Reserve ({policyDraft.reserveKm} km) ={' '}
                          <strong className="text-[#184a3a]">{required} km required</strong>
                        </>
                      ) : 'Select a booking to evaluate eligible EVs.'}
                    </CardDescription>
                  </div>
                  {selectedBooking?.status === 'pending' && (
                    <Button size="sm" variant="secondary" onClick={() => autoMatchBooking(selectedBooking.id)}>
                      <Sparkles size={13} /> Auto-Match Best EV
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2 rounded-xl bg-[#f7fbf9] p-3 sm:grid-cols-3">
                    <RangeSetting label="Pickup estimate (km)" value={policyDraft.pickupEstimateKm} onChange={v => handleRangePolicyUpdate('pickupEstimateKm', v)} />
                    <RangeSetting label="Charging access (km)" value={policyDraft.chargingAccessKm} onChange={v => handleRangePolicyUpdate('chargingAccessKm', v)} />
                    <RangeSetting label="Safety reserve (km)" value={policyDraft.reserveKm} onChange={v => handleRangePolicyUpdate('reserveKm', v)} />
                  </div>

                  <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                    {units.map(u => {
                      const canAssign = ['pending', 'declined'].includes(selectedBooking?.status) && u.eligible;
                      const canFallback = ['pending', 'declined'].includes(selectedBooking?.status) && !u.eligible && u.status === 'available' && governance.manualDispatchFallback;
                      return (
                        <div key={u.id} className={cn('flex items-center gap-3 rounded-xl border p-3', u.eligible ? 'border-[#d6e8e1] bg-white' : 'border-[#eee] bg-[#fafafa] opacity-85')}>
                          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', u.eligible ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                            <CarFront size={18} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#234a42]">{u.id}</span>
                              <span className="text-xs text-[#708b85]">{u.model} · {u.driver}</span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#6a8580]">
                              <span className="flex items-center gap-1"><Battery size={12} /> {u.battery}% · {u.rangeKm} km range</span>
                              <span>{u.location}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            {u.eligible ? (
                              <Button size="sm" disabled={!canAssign} onClick={() => handleAssign(u.id)}>
                                {!['pending', 'declined'].includes(selectedBooking?.status) ? 'Confirmed' : 'Assign EV'}
                              </Button>
                            ) : canFallback ? (
                              <Button size="sm" variant="outline" onClick={() => setOverrideConfirmUnit(u)} className="border-amber-300 text-amber-800">
                                Fallback assign
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700">
                                <X size={12} /> {u.reason.includes('Range') ? 'Range blocked' : u.status}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-[#7f9792]">
                    <AlertTriangle size={12} className="mr-1 -mt-0.5 inline text-amber-600" />
                    Decision support only; it does not replace the vehicle's onboard battery management or safety systems.
                  </p>
                </CardContent>
              </Card>

              {/* Corridor Fleet & Charging Hubs Map */}
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-base">Live fleet & charging hubs (Sayre Hwy corridor)</CardTitle>
                  <span className="text-xs text-[#6f8a84]">Valencia · Malaybalay · Maramag</span>
                </CardHeader>
                <CardContent>
                  <div className="relative h-[220px] overflow-hidden rounded-xl bg-[#e6f1ec]">
                    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                      <rect width="100" height="100" fill="#e6f1ec" />
                      <path d="M10 70 C 25 60, 35 55, 50 45 S 75 30, 90 20" fill="none" stroke="#f2c97a" strokeWidth="2.2" />
                      <path d="M20 20 L 45 50 L 40 90" fill="none" stroke="#fff" strokeWidth="2.5" />
                      <path d="M50 10 L 50 90" fill="none" stroke="#fff" strokeWidth="1.5" />
                      <path d="M5 50 L 95 50" fill="none" stroke="#fff" strokeWidth="1.5" />
                      <text x="18" y="20" fontSize="3.2" fontWeight="700" fill="#7a9a90">MALAYBALAY</text>
                      <text x="58" y="68" fontSize="3.2" fontWeight="700" fill="#7a9a90">VALENCIA</text>
                      <text x="34" y="84" fontSize="2.8" fontWeight="700" fill="#8b9c96">MARAMAG (PHASE II)</text>
                    </svg>

                    {chargingStations.map(st => (
                      <div key={st.id} title={`${st.name} (${st.availableBays}/${st.totalBays} free)`} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${st.lng}%`, top: `${st.lat}%` }}>
                        <div className="flex h-5 w-5 items-center justify-center rounded-md border border-white bg-amber-600 text-white shadow">
                          <BatteryCharging size={11} />
                        </div>
                      </div>
                    ))}

                    {fleet.map(v => (
                      <div key={v.id} className="group absolute -translate-x-1/2 -translate-y-full" style={{ left: `${v.lng}%`, top: `${v.lat}%` }}>
                        <div className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-md',
                          v.status === 'available' ? 'bg-emerald-600' : v.status === 'on-trip' || v.status === 'assigned' ? 'bg-sky-600' : v.status === 'charging' ? 'bg-amber-500' : v.status === 'low-battery' ? 'bg-rose-500' : 'bg-slate-400',
                        )}>
                          <CarFront size={13} />
                        </div>
                        <div className="absolute left-1/2 top-full z-10 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#163a35] px-2 py-1 text-[10px] text-white group-hover:block">
                          {v.id} · {v.battery}% · {v.rangeKm} km
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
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
                      <TableCell className="font-semibold">{d.name}<div className="text-[10px] text-muted-foreground">{d.licenseNo}</div></TableCell>
                      <TableCell className="font-bold text-[#184a3a]">{d.unit || 'None'}</TableCell>
                      <TableCell><Badge variant={d.online ? 'success' : 'outline'}>{d.online ? 'Online' : 'Offline'}</Badge></TableCell>
                      <TableCell><StatusBadge status={d.status} /></TableCell>
                      <TableCell>{d.battery}%</TableCell>
                      <TableCell>{d.tripsToday}</TableCell>
                      <TableCell>★ {d.rating}</TableCell>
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
                      <TableCell className="font-bold text-[#184a3a]">{v.id}</TableCell>
                      <TableCell>{v.model}<div className="text-[10px] text-muted-foreground">{v.plate}</div></TableCell>
                      <TableCell>{v.driver}</TableCell>
                      <TableCell><strong>{v.battery}%</strong> · {v.rangeKm} km</TableCell>
                      <TableCell className="text-xs">{v.location}</TableCell>
                      <TableCell className="font-semibold text-xs">{v.tripId || '—'}</TableCell>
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
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Dispatch Operational Reports</CardTitle>
                <CardDescription>Channel mix, pilot SLA metrics, and complete dispatch log export</CardDescription>
              </div>
              <Button variant="outline" onClick={exportOperationalReport}>
                <Download size={14} /> Export Dispatch CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-[#f9fbfa] p-4">
                  <div className="text-xs text-muted-foreground">Total Bookings</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#184a3a]">{bookings.length}</div>
                </div>
                <div className="rounded-xl border border-border bg-[#f9fbfa] p-4">
                  <div className="text-xs text-muted-foreground">App / Hotline / Street-Hail</div>
                  <div className="mt-1 text-xl font-extrabold text-[#184a3a]">{appCount} / {hotlineCount} / {hailCount}</div>
                </div>
                <div className="rounded-xl border border-border bg-[#f9fbfa] p-4">
                  <div className="text-xs text-muted-foreground">Mean Acceptance</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#184a3a]">{pilotMetrics?.targets?.[0]?.liveValue || '28 sec'}</div>
                </div>
                <div className="rounded-xl border border-border bg-[#f9fbfa] p-4">
                  <div className="text-xs text-muted-foreground">Mean Urban Pickup</div>
                  <div className="mt-1 text-2xl font-extrabold text-[#184a3a]">{pilotMetrics?.targets?.[1]?.liveValue || '6.2 min'}</div>
                </div>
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
                      <TableCell className="font-bold">{b.id}</TableCell>
                      <TableCell className="capitalize">{b.channel}</TableCell>
                      <TableCell className="text-xs">{b.pickup} → {b.dropoff}</TableCell>
                      <TableCell className="text-xs">{b.rangeRequired || '—'} km</TableCell>
                      <TableCell className="text-xs">{b.unit || '—'}</TableCell>
                      <TableCell className="font-semibold">{peso(b.fare)}</TableCell>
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
              <select value={bookingChannel} onChange={e => setBookingChannel(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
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
              <select value={hotlinePayment} onChange={e => setHotlinePayment(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-input bg-white px-3 text-sm">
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
    <label className="block text-[10px] font-semibold text-[#698278]">
      {label}
      <Input
        type="number"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="mt-1 h-9 text-sm font-semibold text-[#315d47]"
      />
    </label>
  );
}
