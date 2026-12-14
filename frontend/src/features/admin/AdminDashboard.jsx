import React from 'react';
import {
  AlertTriangle, BatteryCharging, Bell, CalendarClock, CarFront, CheckCircle2, Download, Info,
  LayoutDashboard, MapPin, MapPinned, Receipt, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import PortalShell from '@/components/portal/PortalShell.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import {
  BookingsTripsView, DriversView, EvChargingView, GovernanceRoadmapView, PassengersView, ServiceAreasView, VehiclesView,
} from '@/features/admin/AdminSubViews.jsx';
import FinanceWorkspace from '@/features/admin/FinanceWorkspace.jsx';
import { csvEscape, peso } from '@/lib/utils.js';

export default function AdminDashboard({ initialTab = 'overview' }) {
  const {
    currentUser, adminProfile, stats, activity, fleet, bookings, ledger, chargingStations, notifications, pilotMetrics,
    reconcileTransaction, pushToast,
  } = useApp();

  const role = currentUser?.role || adminProfile || 'management';
  const canViewPayments = hasPermission(role, 'payments.read.own');
  const canExportReports = hasPermission(role, 'reports.export.own');
  const canReconcilePayments = hasPermission(role, 'payments.reconcile.own');

  const [tab, setTab] = React.useState(initialTab);

  const nav = [
    {
      label: 'OVERVIEW',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'operations.read.own' },
        { id: 'map', label: 'Live fleet map', icon: MapPinned, permission: 'fleet.read.own' },
        { id: 'bookings', label: 'Bookings & trips', icon: CalendarClock, badge: stats.activeBookings, permission: 'operations.read.own' },
      ],
    },
    {
      label: 'FLEET OPERATIONS',
      items: [
        { id: 'vehicles', label: 'Vehicles', icon: CarFront, permission: 'fleet.read.own' },
        { id: 'drivers', label: 'Drivers', icon: Users, permission: 'drivers.read.own' },
        { id: 'charging', label: 'EV & charging', icon: BatteryCharging, permission: 'fleet.read.own' },
        { id: 'areas', label: 'Service areas', icon: MapPin, permission: 'operations.read.own' },
      ],
    },
    {
      label: 'COOPERATIVE',
      items: [
        { id: 'passengers', label: 'Passengers', icon: Users, permission: 'operations.read.own' },
        { id: 'payments', label: 'Payments', icon: Wallet, permission: 'payments.read.own' },
        { id: 'remittance', label: 'Remittance', icon: Receipt, permission: 'remittances.read.own' },
        { id: 'governance', label: 'Governance & audit', icon: ShieldCheck, permission: 'operations.read.own' },
      ],
    },
  ];

  const visibleGroups = nav
    .map(group => ({
      ...group,
      items: group.items.filter(item => hasPermission(role, item.permission) || hasPermission('admin-client', item.permission, adminProfile)),
    }))
    .filter(group => group.items.length > 0);

  function exportSummary() {
    const columns = ['record_type', 'id', 'status', 'passenger_or_driver', 'pickup', 'dropoff', 'meter_fare_php', 'authorized_discount_php', 'amount_php', 'payment', 'battery_percent', 'range_km'];
    const rows = [
      columns,
      ...bookings.map(item => ['booking', item.id, item.status, item.passenger, item.pickup, item.dropoff, item.meterFare ?? item.fare, item.discount || 0, item.fare, item.payment, '', '']),
      ...fleet.map(item => ['vehicle', item.id, item.status, item.driver, item.location, '', '', '', '', '', item.battery, item.rangeKm]),
      ...(canViewPayments ? ledger.map(item => ['payment', item.id, item.status, item.driver, item.trip, '', item.meterFare ?? item.amount, item.discount || 0, item.amount, item.method, '', '']) : []),
    ];
    const csv = rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `buktramco-operations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('Operations summary downloaded as CSV.');
  }

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === tab)?.label || 'Operations overview';

  return (
    <PortalShell
      portalEyebrow="COOPERATIVE PORTAL"
      portalTitle={role}
      groups={visibleGroups}
      activeId={tab}
      onSelect={setTab}
      pageEyebrow="OPERATIONS / BUKTRAMCO"
      pageTitle={activeTitle}
      pageSubtitle="Real-time cooperative visibility across fleet, dispatch, EV charging, and financial settlement."
      headerRight={canExportReports ? (
        <Button variant="outline" size="sm" onClick={exportSummary} className="h-9 rounded-xl font-bold">
          <Download size={14} /> Export summary CSV
        </Button>
      ) : null}
    >
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <PortalStatCard icon={CarFront} label="Active fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note={`${stats.available} available for dispatch`} tone="emerald" />
            <PortalStatCard icon={CalendarClock} label="Active bookings" value={String(stats.activeBookings)} note={`${stats.completedCount} completed trips`} tone="sky" />
            {canViewPayments && <PortalStatCard icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Completed trip ledger" tone="emerald" />}
            <PortalStatCard icon={AlertTriangle} label="Needs attention" value={String(stats.needsAttention)} note="Low charge / charging / maintenance" tone="amber" />
          </div>

          {/* Slide 12 Live Pilot Scorecard */}
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 border-b border-[#edf3f0] pb-4">
              <div>
                <CardTitle>Pilot evaluation scorecard (Slide 12)</CardTitle>
                <CardDescription>{pilotMetrics?.pilotScope || 'Valencia City and Malaybalay City · 3–5 EVs · 2–3 dispatchers · 30 days'}</CardDescription>
              </div>
              <Badge variant="warning" className="font-bold">Preliminary targets · live operational readout</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {(pilotMetrics?.targets || []).map(item => (
                  <div key={item.id} className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#4e6e65]">{item.label}</span>
                      <span className="text-sm font-extrabold text-[#144736] tabular-nums">{item.target}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#78928a]">{item.note}</span>
                      <span className="shrink-0 rounded-md bg-[#e3f3ec] px-2 py-0.5 font-extrabold text-[#144736]">Live: {item.liveValue}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Activity Chart + Live Fleet Map */}
          <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
            <Card>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle>Booking activity</CardTitle>
                  <CardDescription>Digital app and traditional street-hail ride volume</CardDescription>
                </div>
                <Badge variant="secondary" className="font-bold">Last 7 days</Badge>
              </CardHeader>
              <CardContent>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activity} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gDigital" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1f7a5c" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#1f7a5c" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="gStreet" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#e6a23c" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#e6a23c" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6efec" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area type="monotone" dataKey="digital" name="Digital bookings" stroke="#1f7a5c" fill="url(#gDigital)" strokeWidth={2.5} />
                      <Area type="monotone" dataKey="streetHail" name="Street hail" stroke="#e6a23c" fill="url(#gStreet)" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} />
          </div>

          {/* Bottom Summary Cards */}
          <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Recent bookings</CardTitle>
                  <CardDescription>Digital, hotline, and street-hail channels</CardDescription>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setTab('bookings')} className="text-xs font-bold">
                  View all ({bookings.length})
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Passenger</TableHead>
                      <TableHead>Driver / EV</TableHead>
                      <TableHead>Route & Schedule</TableHead>
                      <TableHead>Response</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.slice(0, 6).map(b => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <div className="font-extrabold text-[#12332c]">{b.passenger}</div>
                          <div className="text-[10.5px] font-medium text-[#6d8c83] tabular-nums">{b.id} · {b.payment} ({peso(b.fare)})</div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-bold text-[#1f423b]">{b.driver || 'Unassigned'}</div>
                          <div className="text-[10.5px] text-[#6d8c83]">{b.unit || '—'}</div>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs text-[#4f6d64]">
                          {b.pickup} → {b.dropoff}
                          <div className="text-[10.5px] font-semibold text-indigo-700">
                            {b.scheduledAtIso ? new Date(b.scheduledAtIso).toLocaleString('en-PH') : 'Immediate'}
                          </div>
                        </TableCell>
                        <TableCell><StatusBadge status={b.driverResponse || 'pending'} className="px-2 py-0.5 text-[9.5px]" /></TableCell>
                        <TableCell><StatusBadge status={b.status} className="px-2 py-0.5 text-[10px]" /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <div className="space-y-5">
              <Card>
                <CardHeader className="border-b border-[#edf3f0] pb-3.5">
                  <CardTitle className="flex items-center gap-2"><Bell size={16} className="text-[#184a3a]" /> Notifications & alerts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-4">
                  {notifications.slice(0, 4).map(n => (
                    <div key={n.id} className="flex gap-3 rounded-xl border border-[#e8f0ec] bg-[#f8fbfa] p-3">
                      <div className="mt-0.5 shrink-0">
                        {n.type === 'alert' && <AlertTriangle size={15} className="text-amber-600" />}
                        {n.type === 'info' && <Info size={15} className="text-sky-600" />}
                        {n.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1b3c35]">{n.text}</p>
                        <p className="mt-0.5 text-[10px] text-[#78928a]">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {canViewPayments && (
                <Card>
                  <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[#edf3f0] pb-3.5">
                    <CardTitle>Payment ledger</CardTitle>
                    <Button size="sm" variant="ghost" onClick={() => setTab('payments')} className="text-xs font-bold">Open Finance</Button>
                  </CardHeader>
                  <CardContent className="divide-y divide-[#edf3f0] pt-1">
                    {ledger.slice(0, 4).map(tx => (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold text-[#12332c]">{tx.trip} · {tx.driver}</div>
                          <div className="text-[10.5px] text-[#6d8c83]">{tx.method} · {tx.time}</div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-extrabold text-[#144736] tabular-nums">{peso(tx.amount)}</span>
                          <StatusBadge status={tx.status} className="px-2 py-0.5 text-[9.5px]" />
                          {canReconcilePayments && tx.status === 'pending-verify' && (
                            <Button size="sm" variant="outline" onClick={() => reconcileTransaction(tx.id)} className="h-6 px-2 text-[10px]">
                              Verify
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'map' && <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} tall />}
      {tab === 'bookings' && <BookingsTripsView />}
      {tab === 'vehicles' && <VehiclesView />}
      {tab === 'drivers' && <DriversView />}
      {tab === 'charging' && <EvChargingView />}
      {tab === 'areas' && <ServiceAreasView />}
      {tab === 'passengers' && <PassengersView />}
      {(tab === 'payments' || tab === 'remittance') && (
        <FinanceWorkspace
          key={tab === 'remittance' ? 'remittances' : 'ledger'}
          initialTab={tab === 'remittance' ? 'remittances' : 'ledger'}
          embedded
        />
      )}
      {tab === 'governance' && <GovernanceRoadmapView />}
    </PortalShell>
  );
}
