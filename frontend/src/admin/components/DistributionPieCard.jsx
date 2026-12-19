import React, { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn, peso } from '@/lib/utils.js';

function CustomPieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2 text-xs font-bold text-[#0b1f3a]">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
        <span>{item.name}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4 text-xs">
        <span className="font-semibold text-slate-600">{item.displayValue}</span>
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-[#0b1f3a] tabular-nums">
          {item.pct}%
        </span>
      </div>
    </div>
  );
}

function normalizeSlices(rawItems, formatter = v => String(v)) {
  const total = rawItems.reduce((sum, item) => sum + Number(item.value || 0), 0);
  if (total <= 0) return { slices: [], total: 0 };

  const slices = rawItems
    .filter(item => Number(item.value || 0) > 0)
    .map(item => {
      const value = Number(item.value || 0);
      return {
        ...item,
        value,
        displayValue: formatter(value),
        pct: Math.round((value / total) * 100),
      };
    });

  return { slices, total };
}

/**
 * Interactive Donut / Pie Chart card visualizing live cooperative metrics
 * across Booking Channels, EV Fleet Status, Trip Outcomes, and Payment Mix.
 */
export default function DistributionPieCard({
  activity = [],
  fleet = [],
  bookings = [],
  ledger = [],
  hasFleetPerm = false,
  hasBookingsPerm = false,
  canViewPayments = false,
}) {
  const availableTabs = useMemo(() => {
    const tabs = [{ id: 'channels', label: 'Channels' }];
    if (hasFleetPerm) tabs.push({ id: 'fleet', label: 'Fleet' });
    if (hasBookingsPerm) tabs.push({ id: 'trips', label: 'Trips' });
    if (canViewPayments) tabs.push({ id: 'payments', label: 'Payments' });
    return tabs;
  }, [canViewPayments, hasBookingsPerm, hasFleetPerm]);

  const [selectedTab, setSelectedTab] = useState('channels');
  const [activeIndex, setActiveIndex] = useState(null);

  const activeTab = availableTabs.some(t => t.id === selectedTab)
    ? selectedTab
    : availableTabs[0].id;

  const chartModel = useMemo(() => {
    if (activeTab === 'fleet') {
      let available = 0;
      let onTrip = 0;
      let charging = 0;
      let service = 0;

      for (const unit of fleet) {
        if (unit.status === 'available') available += 1;
        else if (['on-trip', 'assigned', 'en-route', 'in-progress', 'busy'].includes(unit.status)) onTrip += 1;
        else if (unit.status === 'charging') charging += 1;
        else service += 1;
      }

      const { slices, total } = normalizeSlices(
        [
          { name: 'Available', value: available, color: '#10b981' },
          { name: 'On Trip', value: onTrip, color: '#2563eb' },
          { name: 'Charging', value: charging, color: '#0ea5e9' },
          { name: 'Service / Hold', value: service, color: '#f59e0b' },
        ],
        v => `${v} unit${v === 1 ? '' : 's'}`,
      );

      return {
        subtitle: 'Live EV taxi fleet operational readiness',
        centerValue: `${total} EVs`,
        centerLabel: 'Registered Fleet',
        slices,
      };
    }

    if (activeTab === 'trips') {
      let completed = 0;
      let active = 0;
      let cancelled = 0;

      for (const b of bookings) {
        if (b.status === 'completed') completed += 1;
        else if (['cancelled', 'declined'].includes(b.status)) cancelled += 1;
        else active += 1;
      }

      const { slices, total } = normalizeSlices(
        [
          { name: 'Completed', value: completed, color: '#10b981' },
          { name: 'Active Queue', value: active, color: '#2563eb' },
          { name: 'Cancelled', value: cancelled, color: '#f43f5e' },
        ],
        v => `${v} trip${v === 1 ? '' : 's'}`,
      );

      return {
        subtitle: 'Booking completion and queue breakdown',
        centerValue: `${total} Trips`,
        centerLabel: 'Total Bookings',
        slices,
      };
    }

    if (activeTab === 'payments' && canViewPayments) {
      let qrPhp = 0;
      let gcashPhp = 0;
      let cardPhp = 0;
      let cashPhp = 0;

      for (const tx of ledger) {
        const amt = Number(tx.amount || 0);
        const lower = String(tx.method || '').toLowerCase();
        if (lower.includes('qr')) qrPhp += amt;
        else if (lower.includes('gcash')) gcashPhp += amt;
        else if (lower.includes('card')) cardPhp += amt;
        else cashPhp += amt;
      }

      if (qrPhp + gcashPhp + cardPhp + cashPhp === 0) {
        for (const b of bookings) {
          const amt = Number(b.fare || 0);
          const lower = String(b.payment || '').toLowerCase();
          if (lower.includes('qr')) qrPhp += amt;
          else if (lower.includes('gcash')) gcashPhp += amt;
          else if (lower.includes('card')) cardPhp += amt;
          else cashPhp += amt;
        }
      }

      const { slices, total } = normalizeSlices(
        [
          { name: 'Cash Fare', value: cashPhp, color: '#10b981' },
          { name: 'Debit / Credit Card', value: cardPhp, color: '#2563eb' },
          { name: 'GCash Wallet', value: gcashPhp, color: '#6366f1' },
          { name: 'QR Ph', value: qrPhp, color: '#0ea5e9' },
        ],
        v => peso(v),
      );

      return {
        subtitle: 'Settlement mix by payment tender',
        centerValue: peso(total),
        centerLabel: ledger.length ? 'Ledger Total' : 'Booked Fares',
        slices,
      };
    }

    const totalDigital = activity.reduce((s, d) => s + Number(d.digital || 0), 0);
    const totalStreet = activity.reduce((s, d) => s + Number(d.streetHail || 0), 0);

    const { slices, total } = normalizeSlices(
      [
        { name: 'Digital App', value: totalDigital, color: '#2563eb' },
        { name: 'Street Hail', value: totalStreet, color: '#38bdf8' },
      ],
      v => `${v} rides`,
    );

    return {
      subtitle: '7-day passenger acquisition breakdown',
      centerValue: `${total}`,
      centerLabel: 'Total Rides',
      slices,
    };
  }, [activeTab, activity, bookings, canViewPayments, fleet, ledger]);

  const focusedSlice = activeIndex !== null ? chartModel.slices[activeIndex] : null;

  return (
    <Card className="admin-surface-card flex h-full flex-col">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <PieChartIcon size={17} />
          </div>
          <div>
            <CardTitle className="text-[#0b1f3a]">Distribution Share</CardTitle>
            <CardDescription>{chartModel.subtitle}</CardDescription>
          </div>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
          {availableTabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedTab(t.id);
                setActiveIndex(null);
              }}
              className={cn(
                'cursor-pointer rounded-lg px-2.5 py-1 transition',
                activeTab === t.id
                  ? 'bg-white text-[#0b1f3a] shadow-xs'
                  : 'text-slate-500 hover:text-[#0b1f3a]',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center gap-5 pt-4 sm:flex-row sm:items-center">
        {chartModel.slices.length ? (
          <>
            {/* Interactive Donut Container */}
            <div className="relative mx-auto h-[204px] w-[204px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartModel.slices}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={4}
                    cornerRadius={6}
                    stroke="none"
                    onMouseEnter={(_, idx) => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {chartModel.slices.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        fillOpacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                        style={{ outline: 'none', cursor: 'pointer', transition: 'fill-opacity 180ms ease' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Metric Readout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <span className="text-xl font-extrabold tracking-tight text-[#0b1f3a] tabular-nums">
                  {focusedSlice ? `${focusedSlice.pct}%` : chartModel.centerValue}
                </span>
                <span className="mt-0.5 line-clamp-1 max-w-[110px] text-[10.5px] font-semibold text-slate-500">
                  {focusedSlice ? focusedSlice.name : chartModel.centerLabel}
                </span>
              </div>
            </div>

            {/* Interactive Breakdown Legend */}
            <div className="min-w-0 flex-1 space-y-2.5">
              {chartModel.slices.map((item, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    className={cn(
                      'w-full cursor-pointer rounded-xl border p-2.5 text-left transition',
                      isActive
                        ? 'border-blue-200 bg-[#eff6ff]/70 shadow-xs'
                        : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-[#0b1f3a]">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="shrink-0 font-bold text-[#0b1f3a] tabular-nums">
                        {item.displayValue}
                        <span className="ml-1.5 text-[11px] font-semibold text-slate-500">({item.pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(item.pct, 4)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-xs font-medium text-slate-500">
            No distribution data recorded for this view yet.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
