import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn } from '@/lib/utils.js';

function CustomBarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const digital = Number(payload.find(p => p.dataKey === 'digital')?.value || 0);
  const street = Number(payload.find(p => p.dataKey === 'streetHail')?.value || 0);
  const total = digital + street;
  const digitalPct = total > 0 ? Math.round((digital / total) * 100) : 0;

  return (
    <div className="min-w-[180px] rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-sm">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="text-xs font-bold text-[#0b1f3a]">{label}</span>
        <span className="rounded-md bg-[#eff6ff] px-1.5 py-0.5 text-[10.5px] font-bold text-[#2563eb] tabular-nums">
          {total} total
        </span>
      </div>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-[#2563eb]" /> Digital App
          </span>
          <span className="font-bold text-[#0b1f3a] tabular-nums">{digital} ({digitalPct}%)</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-[#38bdf8]" /> Street Hail
          </span>
          <span className="font-bold text-[#0b1f3a] tabular-nums">{street} ({total > 0 ? 100 - digitalPct : 0}%)</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Modern 7-day booking activity BarChart featuring SVG gradients, interactive
 * grouped/stacked view switcher, peak telemetry badges, and rich glass tooltips.
 */
export default function BookingActivityCard({ activity = [] }) {
  const [chartMode, setChartMode] = useState('grouped');

  const { totalDigital, totalStreet, totalWeekly, digitalShare, peakDay } = useMemo(() => {
    let dig = 0;
    let str = 0;
    let best = { day: '—', total: 0 };

    for (const d of activity) {
      const a = Number(d.digital || 0);
      const b = Number(d.streetHail || 0);
      dig += a;
      str += b;
      if (a + b >= best.total) best = { day: d.day, total: a + b };
    }

    const total = dig + str;
    return {
      totalDigital: dig,
      totalStreet: str,
      totalWeekly: total,
      digitalShare: total > 0 ? Math.round((dig / total) * 100) : 0,
      peakDay: best,
    };
  }, [activity]);

  return (
    <Card className="admin-surface-card flex h-full flex-col">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <BarChart3 size={17} />
          </div>
          <div>
            <CardTitle className="text-[#0b1f3a]">Booking Activity</CardTitle>
            <CardDescription>7-day Digital App vs Street Hail ride demand</CardDescription>
          </div>
        </div>

        {/* Interactive Chart Mode Toggle */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setChartMode('grouped')}
            className={cn(
              'cursor-pointer rounded-lg px-2.5 py-1 transition',
              chartMode === 'grouped'
                ? 'bg-white text-[#0b1f3a] shadow-xs'
                : 'text-slate-500 hover:text-[#0b1f3a]',
            )}
          >
            Grouped
          </button>
          <button
            type="button"
            onClick={() => setChartMode('stacked')}
            className={cn(
              'cursor-pointer rounded-lg px-2.5 py-1 transition',
              chartMode === 'stacked'
                ? 'bg-white text-[#0b1f3a] shadow-xs'
                : 'text-slate-500 hover:text-[#0b1f3a]',
            )}
          >
            Stacked
          </button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
        {/* Micro-KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
            <div className="text-[10.5px] font-medium text-slate-500">Weekly Volume</div>
            <div className="mt-0.5 text-base font-extrabold text-[#0b1f3a] tabular-nums">{totalWeekly} rides</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
            <div className="text-[10.5px] font-medium text-slate-500">Digital Share</div>
            <div className="mt-0.5 text-base font-extrabold text-[#2563eb] tabular-nums">{digitalShare}%</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
            <div className="text-[10.5px] font-medium text-slate-500">Peak Day</div>
            <div className="mt-0.5 text-base font-extrabold text-[#0b1f3a] tabular-nums">
              {peakDay.day} <span className="text-xs font-semibold text-slate-500">({peakDay.total})</span>
            </div>
          </div>
        </div>

        {/* Gradient BarChart */}
        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activity} margin={{ top: 8, right: 6, left: -18, bottom: 0 }} barGap={5} barCategoryGap="24%">
              <defs>
                <linearGradient id="bkBarDigitalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                  <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.92} />
                </linearGradient>
                <linearGradient id="bkBarStreetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11.5, fontWeight: 600, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                dy={6}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: '#f1f5f9', radius: 8 }} />
              <Bar
                dataKey="digital"
                name="Digital App"
                stackId={chartMode === 'stacked' ? 'volume' : undefined}
                fill="url(#bkBarDigitalGrad)"
                radius={chartMode === 'stacked' ? [0, 0, 4, 4] : [6, 6, 2, 2]}
                maxBarSize={chartMode === 'stacked' ? 28 : 20}
              />
              <Bar
                dataKey="streetHail"
                name="Street Hail"
                stackId={chartMode === 'stacked' ? 'volume' : undefined}
                fill="url(#bkBarStreetGrad)"
                radius={chartMode === 'stacked' ? [6, 6, 0, 0] : [6, 6, 2, 2]}
                maxBarSize={chartMode === 'stacked' ? 28 : 20}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Clean Bottom Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8]" />
              Digital App ({totalDigital})
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-b from-[#38bdf8] to-[#0284c7]" />
              Street Hail ({totalStreet})
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-400">Live telemetry feed</span>
        </div>
      </CardContent>
    </Card>
  );
}
