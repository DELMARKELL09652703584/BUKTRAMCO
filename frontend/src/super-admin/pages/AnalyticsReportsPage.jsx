import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Super Admin Analytics & Operational Benchmarks page displaying 7-day channel
 * volume bar chart, driver earnings leaderboard, and Slide 12 pilot SLA targets.
 */
export default function AnalyticsReportsPage({ activity, drivers, pilotMetrics }) {
  return (
    <div className="space-y-5">
      <Card className="super-admin-surface-card">
        <CardHeader>
          <CardTitle>7-Day Channel Volume</CardTitle>
          <CardDescription>Digital app bookings vs traditional street-hail volume</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6efec" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="digital" name="Digital Bookings" fill="#184a3a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="streetHail" name="Street Hail" fill="#e6a23c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="super-admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-3.5">
            <CardTitle>Driver Earnings Leaderboard</CardTitle>
            <CardDescription>Today&apos;s cooperative shift ranking</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[#edf3f0] pt-1">
            {[...drivers].sort((a, b) => b.earnings - a.earnings).map((d, idx) => (
              <div key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold tabular-nums',
                    idx === 0 ? 'bg-amber-100 text-amber-800' : 'bg-[#eef5f2] text-[#184a3a]',
                  )}>
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="font-extrabold text-[#12332c]">{d.name}</div>
                    <div className="text-[10.5px] text-[#6d8c83]">{d.unit} · {d.tripsToday} trips</div>
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(d.earnings)}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="super-admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-3.5">
            <CardTitle>Pilot SLA Targets (Slide 12)</CardTitle>
            <CardDescription>Live evaluation benchmark readouts</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 pt-4 sm:grid-cols-2">
            {(pilotMetrics?.targets || []).map(t => (
              <div key={t.id} className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 text-xs">
                <div className="font-bold text-[#4e6e65]">{t.label}</div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <strong className="text-sm font-extrabold text-[#144736] tabular-nums">{t.target}</strong>
                  <span className="rounded-md bg-[#e3f3ec] px-2 py-0.5 text-[10px] font-bold text-[#144736]">Live: {t.liveValue}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
