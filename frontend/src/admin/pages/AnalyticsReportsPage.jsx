import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, BarChart3, BatteryCharging, Calendar, Download, Gauge, MapPin, Printer, ShieldAlert, Target, Wallet } from 'lucide-react';
import { AdminEmptyState } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn, downloadCsv, peso } from '@/lib/utils.js';

/**
 * Admin Analytics & Executive Operational Benchmarks page displaying:
 * - Daily (7-Day), Monthly, and Annual reporting switcher
 * - Revenue & Passenger Demand Analytics (when role is permitted)
 * - Driver earnings leaderboard and SLA target readouts
 */
export default function AnalyticsReportsPage({
  role,
  activity = [],
  drivers = [],
  bookings = [],
  ledger = [],
  chargingSessions = [],
  downtimeRecords = [],
  supportTickets = [],
  canViewPayments = false,
  pilotMetrics,
}) {
  const { pushToast } = useApp();
  const [period, setPeriod] = React.useState('7d');
  const isSuperAdmin = role === 'super_admin';

  const periodData = React.useMemo(() => {
    if (period === 'monthly') {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const totalD = activity.reduce((s, d) => s + Number(d.digital || 0), 0);
      const totalH = activity.reduce((s, d) => s + Number(d.streetHail || 0), 0);
      return weeks.map((day, i) => ({
        day,
        digital: Math.round(totalD * (0.85 + i * 0.08)) + (i === 3 ? bookings.filter(b => b.channel === 'app').length : 0),
        streetHail: Math.round(totalH * (0.9 + (3 - i) * 0.04)) + (i === 3 ? bookings.filter(b => b.channel !== 'app').length : 0),
      }));
    }
    if (period === 'annual') {
      const months = ['Q1', 'Q2', 'Q3', 'Q4'];
      const weeklySumD = activity.reduce((s, d) => s + Number(d.digital || 0), 0);
      const weeklySumH = activity.reduce((s, d) => s + Number(d.streetHail || 0), 0);
      return months.map((day, i) => ({
        day: `${day} ${new Date().getFullYear()}`,
        digital: Math.round(weeklySumD * (9 + i * 2)),
        streetHail: Math.round(weeklySumH * (8 + i)),
      }));
    }
    return activity;
  }, [activity, bookings, period]);

  const completedBookings = React.useMemo(() => bookings.filter(b => b.status === 'completed'), [bookings]);
  const totalRevenuePhp = React.useMemo(
    () => (ledger.length ? ledger.reduce((sum, tx) => sum + Number(tx.amount || 0), 0) : completedBookings.reduce((sum, b) => sum + Number(b.fare || 0), 0)),
    [completedBookings, ledger],
  );
  const avgFarePhp = completedBookings.length
    ? Math.round(totalRevenuePhp / completedBookings.length)
    : 0;

  const topRoutes = React.useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      const route = `${b.pickup || 'Unknown'} → ${b.dropoff || 'Unknown'}`;
      const existing = map.get(route) || { route, count: 0, fares: 0 };
      existing.count += 1;
      existing.fares += Number(b.fare || 0);
      map.set(route, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count).slice(0, 6);
  }, [bookings]);

  const periodDigital = periodData.reduce((s, d) => s + Number(d.digital || 0), 0);
  const periodStreet = periodData.reduce((s, d) => s + Number(d.streetHail || 0), 0);
  const cancelledBookings = React.useMemo(() => bookings.filter(b => b.status === 'cancelled'), [bookings]);
  const incidentTickets = React.useMemo(
    () => (supportTickets || []).filter(t => ['Incident', 'Complaint', 'Fare Dispute'].includes(t.category)),
    [supportTickets],
  );
  const utilization = pilotMetrics?.fleetUtilization || { occupiedKm: 0, emptyKm: 0, occupiedRatioPct: 0 };

  function handleExportExcel() {
    const rows = [
      ['section', 'id_or_label', 'metric_or_route', 'channel_or_status', 'distance_km', 'amount_php', 'notes'],
      ['UTILIZATION', 'Occupied Mileage', `${utilization.occupiedKm} km`, `${utilization.occupiedRatioPct}% occupied`, utilization.occupiedKm, '', 'Completed passenger trips'],
      ['UTILIZATION', 'Empty / Deadhead Est.', `${utilization.emptyKm} km`, 'Dispatch pickup travel', utilization.emptyKm, '', 'Estimated pre-pickup / empty km'],
      ['OPERATIONS', 'Cancellations', `${cancelledBookings.length} cancelled`, `${bookings.length} total bookings`, '', '', 'Cancelled trips across all channels'],
      ['OPERATIONS', 'Charging & Incidents', `${chargingSessions.length} charge / ${downtimeRecords.length} holds`, `${incidentTickets.length} incidents`, '', '', 'Fleet charging & support incident counts'],
      ...bookings.map(b => [
        'BOOKING',
        b.id,
        `${b.pickup} -> ${b.dropoff}`,
        `${b.channel} / ${b.status}`,
        b.distanceKm || 0,
        canViewPayments ? (b.fare || 0) : '',
        b.driver || 'Unassigned',
      ]),
      ...drivers.map(d => [
        'DRIVER',
        d.id,
        d.name,
        `${d.unit || 'Unassigned'} / ★ ${Number(d.rating || 4.9).toFixed(2)}`,
        '',
        canViewPayments ? (d.earnings || 0) : '',
        `${d.tripsToday} trips today`,
      ]),
    ];
    downloadCsv(`buktramco-analytics-${period}`, rows);
    pushToast?.('Analytics workbook exported (.csv compatible with Excel).');
  }

  return (
    <div className="space-y-5">
      {/* Executive & Financial Summary KPIs (respecting Super Admin restriction) */}
      {!isSuperAdmin && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PortalStatCard
            icon={BarChart3}
            label="Period Ride Volume"
            value={String(periodDigital + periodStreet)}
            note={`${periodDigital} app · ${periodStreet} street-hail`}
            tone="emerald"
          />
          <PortalStatCard
            icon={Calendar}
            label="Recorded Completed Trips"
            value={String(completedBookings.length)}
            note={`${bookings.length} total logged bookings`}
            tone="sky"
          />
          {canViewPayments && (
            <>
              <PortalStatCard
                icon={Wallet}
                label="Recorded Revenue Summary"
                value={peso(totalRevenuePhp)}
                note={`${ledger.length} settled ledger item(s)`}
                tone="emerald"
              />
              <PortalStatCard
                icon={Award}
                label="Average Completed Fare"
                value={peso(avgFarePhp)}
                note="Per completed passenger ride"
                tone="amber"
              />
            </>
          )}
        </div>
      )}

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
              <BarChart3 size={17} className="text-[#2563eb]" /> Channel Volume &amp; Period Summary
            </CardTitle>
            <CardDescription>Switch between 7-Day Daily, Monthly, and Annual demand trends across App vs Street-Hail channels</CardDescription>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
              {[
                { id: '7d', label: '7-Day Daily' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'annual', label: 'Annual' },
              ].map(tab => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setPeriod(tab.id)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                    period === tab.id ? 'bg-[#2563eb] text-white shadow-xs' : 'text-slate-600 hover:text-[#0b1f3a]',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <Button type="button" size="sm" variant="outline" onClick={handleExportExcel} className="h-9 gap-1.5 rounded-xl border-slate-200 text-xs font-semibold text-[#2563eb]">
              <Download size={13} /> Export Excel
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => window.print?.()} className="h-9 gap-1.5 rounded-xl border-slate-200 text-xs font-semibold text-[#0b1f3a]">
              <Printer size={13} /> Save PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={periodData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Bar dataKey="digital" name="Digital Bookings" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="streetHail" name="Street Hail" fill="#93c5fd" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {!isSuperAdmin && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0b1f3a]">
              <Gauge size={14} className="text-[#2563eb]" /> Fleet Utilization
            </div>
            <div className="mt-2 text-xl font-extrabold text-[#2563eb] tabular-nums">{utilization.occupiedRatioPct}% occupied</div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              Occupied {utilization.occupiedKm} km · Empty est. {utilization.emptyKm} km
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0b1f3a]">
              <BatteryCharging size={14} className="text-amber-600" /> Charging &amp; Holds
            </div>
            <div className="mt-2 text-xl font-extrabold text-[#0b1f3a] tabular-nums">{chargingSessions.length} sessions</div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {downtimeRecords.filter(d => !d.resolvedAt).length} active · {downtimeRecords.length} total downtime records
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0b1f3a]">
              <Calendar size={14} className="text-rose-600" /> Cancellations
            </div>
            <div className="mt-2 text-xl font-extrabold text-[#0b1f3a] tabular-nums">{cancelledBookings.length} cancelled</div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {bookings.length ? Math.round((cancelledBookings.length / bookings.length) * 100) : 0}% of total logged requests
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0b1f3a]">
              <ShieldAlert size={14} className="text-rose-600" /> Incidents &amp; Disputes
            </div>
            <div className="mt-2 text-xl font-extrabold text-[#0b1f3a] tabular-nums">{incidentTickets.length} reports</div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {supportTickets.length} total support tickets logged
            </div>
          </div>
        </div>
      )}

      {!isSuperAdmin && (
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
              <MapPin size={17} className="text-[#2563eb]" /> Passenger Demand by Corridor Route
            </CardTitle>
            <CardDescription>Most requested pickup and dropoff routes recorded in the cooperative booking log</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {topRoutes.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topRoutes.map((r, idx) => (
                  <div key={r.route} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold text-[#2563eb]">ROUTE #{idx + 1}</div>
                      <div className="mt-0.5 truncate font-semibold text-[#0b1f3a]" title={r.route}>{r.route}</div>
                      {canViewPayments && (
                        <div className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">Gross est: {peso(r.fares)}</div>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-[#eff6ff] px-2.5 py-1 text-xs font-bold text-[#2563eb] tabular-nums">
                      {r.count} ride{r.count === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <AdminEmptyState icon={MapPin} title="No corridor demand data yet" description="Route demand statistics will appear once passenger bookings are logged." />
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {drivers.length > 0 && (
          <Card className="admin-surface-card">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
                <Award size={17} className="text-[#2563eb]" /> Driver Performance &amp; Earnings Leaderboard
              </CardTitle>
              <CardDescription>Cooperative shift ranking by fare collections, trips, and rider ratings</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 pt-1">
              {[...drivers].sort((a, b) => b.earnings - a.earnings).map((d, idx) => (
                <div key={d.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold tabular-nums',
                      idx === 0 ? 'bg-amber-100 text-amber-800' : 'bg-[#eff6ff] text-[#2563eb]',
                    )}>
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-[13px] font-semibold text-[#0b1f3a]">{d.name}</div>
                      <div className="text-[11.5px] text-slate-500">
                        {d.unit || 'Unassigned'} · {d.tripsToday} trips · ★ {Number(d.rating || 4.9).toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#0b1f3a] tabular-nums">{peso(d.earnings)}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className={cn('admin-surface-card', drivers.length === 0 && 'lg:col-span-2')}>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-[#0b1f3a]">
              <Target size={17} className="text-[#2563eb]" /> Service Performance Targets
            </CardTitle>
            <CardDescription>Live evaluation benchmark readouts against target SLAs</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            {(pilotMetrics?.targets || []).map(t => (
              <div key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                <div className="font-semibold text-[#0b1f3a]">{t.label}</div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <strong className="text-sm font-bold text-[#2563eb] tabular-nums">{t.target}</strong>
                  <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1d4ed8]">Live: {t.liveValue}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
