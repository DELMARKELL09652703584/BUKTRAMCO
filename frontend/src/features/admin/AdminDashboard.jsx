import React from 'react';
import {
  AlertTriangle, BatteryCharging, Bell, CalendarClock, CarFront, CheckCircle2, Download, Info, LayoutDashboard, MapPin, MapPinned, Receipt, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';
import FinanceWorkspace from '@/features/admin/FinanceWorkspace.jsx';
import {
  BookingsTripsView, DriversView, EvChargingView, GovernanceRoadmapView, PassengersView, ServiceAreasView, VehiclesView,
} from '@/features/admin/AdminSubViews.jsx';
import { cn, csvEscape, peso } from '@/lib/utils.js';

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

  // Slide 5 sidebar structure matching screenshot
  const nav = [
    {
      section: 'OVERVIEW',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'operations.read.own' },
        { id: 'map', label: 'Live fleet map', icon: MapPinned, permission: 'fleet.read.own' },
        { id: 'bookings', label: 'Bookings & trips', icon: CalendarClock, badge: stats.activeBookings, permission: 'operations.read.own' },
      ],
    },
    {
      section: 'FLEET OPERATIONS',
      items: [
        { id: 'vehicles', label: 'Vehicles', icon: CarFront, permission: 'fleet.read.own' },
        { id: 'drivers', label: 'Drivers', icon: Users, permission: 'drivers.read.own' },
        { id: 'charging', label: 'EV & charging', icon: BatteryCharging, permission: 'fleet.read.own' },
        { id: 'areas', label: 'Service areas', icon: MapPin, permission: 'operations.read.own' },
      ],
    },
    {
      section: 'COOPERATIVE',
      items: [
        { id: 'passengers', label: 'Passengers', icon: Users, permission: 'operations.read.own' },
        { id: 'payments', label: 'Payments', icon: Wallet, permission: 'payments.read.own' },
        { id: 'remittance', label: 'Remittance', icon: Receipt, permission: 'remittances.read.own' },
        { id: 'governance', label: 'Governance & audit', icon: ShieldCheck, permission: 'operations.read.own' },
      ],
    },
  ];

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

  return (
    <div className="mx-auto flex max-w-[1600px] gap-0 px-4 py-5">
      {/* Slide 5 Sidebar */}
      <aside className="hidden w-[250px] shrink-0 pr-5 lg:block">
        <div className="sticky top-24">
          <div className="mb-4 px-2">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#7a9490]">COOPERATIVE PORTAL</div>
            <div className="mt-1 text-lg font-bold capitalize text-[#183a35]">{adminProfile}</div>
          </div>
          {nav.map(group => {
            const visibleItems = group.items.filter(item => hasPermission(role, item.permission) || hasPermission('admin-client', item.permission, adminProfile));
            if (!visibleItems.length) return null;
            return (
              <div key={group.section} className="mb-4">
                <div className="px-3 pb-2 text-[10px] font-bold tracking-[0.18em] text-[#8aa3a0]">{group.section}</div>
                <div className="space-y-1">
                  {visibleItems.map(item => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setTab(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                          active ? 'bg-[#184a3a] text-white shadow-sm' : 'text-[#456a62] hover:bg-[#eaf3f0]',
                        )}
                      >
                        <Icon size={16} />
                        <span className="flex-1 text-left">{item.label}</span>
                        {item.badge > 0 && (
                          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', active ? 'bg-white/20 text-white' : 'bg-[#dff3ea] text-[#184a3a]')}>
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Mobile section quick bar */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {nav.flatMap(g => g.items).map(item => (
            <Button key={item.id} size="sm" variant={tab === item.id ? 'default' : 'outline'} onClick={() => setTab(item.id)} className="shrink-0 text-xs">
              {item.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-[#7e9892]">OPERATIONS / BUKTRAMCO</div>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#163a35] sm:text-4xl">
              {nav.flatMap(g => g.items).find(i => i.id === tab)?.label || 'Operations overview'}
            </h1>
            <p className="mt-1 text-[15px] text-[#6a8580]">
              Real-time cooperative visibility across fleet, dispatch, EV charging, and financial settlement.
            </p>
          </div>
          {canExportReports && (
            <Button variant="outline" onClick={exportSummary}>
              <Download size={15} /> Export summary CSV
            </Button>
          )}
        </div>

        {tab === 'overview' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Active fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} sub={`${stats.available} available for dispatch`} accent="text-[#184a3a]" />
              <StatCard label="Active bookings" value={String(stats.activeBookings)} sub={`${stats.completedCount} completed trips`} accent="text-[#1f6a9a]" />
              {canViewPayments && <StatCard label="Recorded fares" value={peso(stats.recordedFares)} sub="Completed trip ledger" accent="text-[#184a3a]" />}
              <StatCard label="Needs attention" value={String(stats.needsAttention)} sub="Low charge / charging / maintenance" accent="text-[#c97a1a]" warn />
            </div>

            {/* Slide 12 Live Pilot Scorecard */}
            <Card>
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle>Pilot evaluation scorecard (Slide 12)</CardTitle>
                  <CardDescription>{pilotMetrics?.pilotScope || 'Valencia City and Malaybalay City · 3–5 EVs · 2–3 dispatchers · 30 days'}</CardDescription>
                </div>
                <Badge variant="warning">Preliminary targets · live operational readout</Badge>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {(pilotMetrics?.targets || []).map(item => (
                    <div key={item.id} className="rounded-xl border border-[#edf1ee] bg-[#f9fbfa] p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[#537266]">{item.label}</span>
                        <span className="text-sm font-extrabold text-[#245b43]">{item.target}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#8a9e99]">{item.note}</span>
                        <span className="font-bold text-[#184a3a]">Live: {item.liveValue}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Activity Chart + Live Fleet Map */}
            <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
              <Card>
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle>Booking activity</CardTitle>
                    <CardDescription>Digital and traditional street-hail ride volume</CardDescription>
                  </div>
                  <Badge variant="secondary">Last 7 days</Badge>
                </CardHeader>
                <CardContent>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activity} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
                        <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6f8a84' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#6f8a84' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 13 }} />
                        <Legend wrapperStyle={{ fontSize: 13 }} />
                        <Area type="monotone" dataKey="digital" name="Digital bookings" stroke="#1f7a5c" fill="url(#gDigital)" strokeWidth={2.5} />
                        <Area type="monotone" dataKey="streetHail" name="Street hail" stroke="#e6a23c" fill="url(#gStreet)" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <FleetMap fleet={fleet} chargingStations={chargingStations} />
            </div>

            {/* Bottom Summary Cards */}
            <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle>Recent bookings</CardTitle>
                    <CardDescription>Digital, hotline, and street-hail channels</CardDescription>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setTab('bookings')}>View all ({bookings.length})</Button>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e3eeea] text-left text-[11px] font-bold tracking-[0.12em] text-[#7a9490]">
                          <th className="pb-3 pr-3">PASSENGER</th>
                          <th className="pb-3 pr-3">DRIVER / EV</th>
                          <th className="pb-3 pr-3">ROUTE & SCHEDULE</th>
                          <th className="pb-3 pr-3">RESPONSE</th>
                          <th className="pb-3">STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 6).map(b => (
                          <tr key={b.id} className="border-b border-[#eef5f2] last:border-0">
                            <td className="py-2.5 pr-3">
                              <div className="font-semibold text-[#184a3a]">{b.passenger}</div>
                              <div className="text-[10px] text-[#7a9490]">{b.id} · {b.payment} ({peso(b.fare)})</div>
                            </td>
                            <td className="py-2.5 pr-3 text-xs text-[#2e4f49]">
                              {b.driver || 'Unassigned'}
                              <div className="text-[10px] text-[#7a9490]">{b.unit || '—'}</div>
                            </td>
                            <td className="max-w-[190px] truncate py-2.5 pr-3 text-xs text-[#56706a]">
                              {b.pickup} → {b.dropoff}
                              <div className="text-[10px] text-indigo-700">{b.scheduledAtIso ? new Date(b.scheduledAtIso).toLocaleString('en-PH') : 'Immediate'}</div>
                            </td>
                            <td className="py-2.5 pr-3"><StatusBadge status={b.driverResponse || 'pending'} className="px-2 py-0.5 text-[9px]" /></td>
                            <td className="py-2.5"><StatusBadge status={b.status} className="px-2 py-0.5 text-[10px]" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-5">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base"><Bell size={16} /> Notifications & alerts</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {notifications.slice(0, 4).map(n => (
                      <div key={n.id} className="flex gap-3 rounded-xl bg-[#f7fbf9] p-3">
                        <div className="mt-0.5">
                          {n.type === 'alert' && <AlertTriangle size={16} className="text-amber-600" />}
                          {n.type === 'info' && <Info size={16} className="text-sky-600" />}
                          {n.type === 'success' && <CheckCircle2 size={16} className="text-emerald-600" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-[#2f4f49]">{n.text}</p>
                          <p className="mt-0.5 text-[10px] text-[#819894]">{n.time}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {canViewPayments && (
                  <Card>
                    <CardHeader className="flex-row items-center justify-between space-y-0">
                      <CardTitle className="text-base">Payment ledger</CardTitle>
                      <Button size="sm" variant="ghost" onClick={() => setTab('payments')}>Open Finance</Button>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {ledger.slice(0, 4).map(tx => (
                        <div key={tx.id} className="flex items-center justify-between gap-3 border-b border-[#eef5f2] py-2 last:border-0">
                          <div>
                            <div className="text-xs font-semibold text-[#264a43]">{tx.trip} · {tx.driver}</div>
                            <div className="text-[10px] text-[#7f9792]">{tx.method} · {tx.time}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#1f4a40]">{peso(tx.amount)}</span>
                            <StatusBadge status={tx.status} className="px-2 py-0.5 text-[9px]" />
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
          </>
        )}

        {tab === 'map' && <FleetMap fleet={fleet} chargingStations={chargingStations} tall />}
        {tab === 'bookings' && <BookingsTripsView />}
        {tab === 'vehicles' && <VehiclesView />}
        {tab === 'drivers' && <DriversView />}
        {tab === 'charging' && <EvChargingView />}
        {tab === 'areas' && <ServiceAreasView />}
        {tab === 'passengers' && <PassengersView />}
        {(tab === 'payments' || tab === 'remittance') && <FinanceWorkspace />}
        {tab === 'governance' && <GovernanceRoadmapView />}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, accent, warn }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="text-[13px] font-medium text-[#6f8a84]">{label}</div>
          {warn && <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />}
        </div>
        <div className={cn('mt-2 text-4xl font-extrabold tracking-tight', accent)}>{value}</div>
        <div className="mt-2 text-sm text-[#6a8580]">{sub}</div>
      </CardContent>
    </Card>
  );
}

function FleetMap({ fleet, chargingStations = [], tall = false }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Live fleet overview</CardTitle>
          <CardDescription>Sayre Highway service corridor & charging hubs</CardDescription>
        </div>
        <Badge variant="success" className="gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" /> Telemetry active
        </Badge>
      </CardHeader>
      <CardContent>
        <div className={cn('relative overflow-hidden rounded-xl bg-[#dfeee8]', tall ? 'h-[440px]' : 'h-[260px]')}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#cfe2d9" strokeWidth="0.3" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="#e6f1ec" />
            <rect width="100" height="100" fill="url(#grid)" />
            <path d="M10 70 C 25 60, 35 55, 50 45 S 75 30, 90 20" fill="none" stroke="#f7fbf9" strokeWidth="4" />
            <path d="M10 70 C 25 60, 35 55, 50 45 S 75 30, 90 20" fill="none" stroke="#f2c97a" strokeWidth="1.8" />
            <path d="M20 20 L 45 50 L 40 90" fill="none" stroke="#fff" strokeWidth="2.5" />
            <path d="M50 10 L 50 90" fill="none" stroke="#fff" strokeWidth="1.5" />
            <path d="M5 50 L 95 50" fill="none" stroke="#fff" strokeWidth="1.5" />
            <path d="M75 0 C 72 20, 80 35, 70 55 S 78 80, 72 100" fill="none" stroke="#b9dced" strokeWidth="2.5" />
            <text x="18" y="28" fontSize="3.2" fontWeight="700" fill="#7a9a90">MALAYBALAY</text>
            <text x="58" y="72" fontSize="3.2" fontWeight="700" fill="#7a9a90">VALENCIA</text>
            <text x="72" y="40" fontSize="2.4" fill="#8fb3c9" fontStyle="italic">Pulangi River</text>
          </svg>
          {chargingStations.map(st => (
            <div key={st.id} title={st.name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${st.lng}%`, top: `${st.lat}%` }}>
              <div className="flex h-5 w-5 items-center justify-center rounded-md border border-white bg-amber-600 text-white shadow">
                <BatteryCharging size={11} />
              </div>
            </div>
          ))}
          {fleet.map(v => (
            <div key={v.id} className="group absolute -translate-x-1/2 -translate-y-full" style={{ left: `${v.lng}%`, top: `${v.lat}%` }}>
              <div className={cn(
                'relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-md',
                v.status === 'available' ? 'bg-emerald-600' : v.status === 'on-trip' || v.status === 'assigned' ? 'bg-sky-600' : v.status === 'charging' ? 'bg-amber-500' : v.status === 'low-battery' || v.status === 'maintenance' ? 'bg-rose-500' : 'bg-slate-400',
              )}>
                <CarFront size={13} />
              </div>
              <div className="absolute left-1/2 top-full z-10 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-[#163a35] px-2 py-0.5 text-[10px] text-white group-hover:block">
                {v.id} · {v.battery}% · {v.driver}
              </div>
            </div>
          ))}
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-lg bg-white/90 px-3 py-1.5 text-[10px] font-semibold text-[#56706a] shadow-sm backdrop-blur">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-600" />Available</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-600" />On trip</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" />Charging</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />Attention</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
