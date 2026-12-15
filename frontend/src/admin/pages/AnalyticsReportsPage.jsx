import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, BarChart3, Target } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn, peso } from '@/lib/utils.js';

/**
 * Admin Analytics & Operational Benchmarks page displaying 7-day channel
 * volume bar chart, driver earnings leaderboard, and cooperative SLA targets.
 */
export default function AnalyticsReportsPage({ activity = [], drivers = [], pilotMetrics }) {
  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#edf3f0] pb-4">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 size={17} className="text-[#184a3a]" /> 7-Day Channel Volume
          </CardTitle>
          <CardDescription>Daily comparison of Mobile App bookings vs Street Hail pickups</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6efec" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#55746c' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#55746c' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Bar dataKey="digital" name="Digital Bookings" fill="#184a3a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="streetHail" name="Street Hail" fill="#e6a23c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-4">
            <CardTitle className="flex items-center gap-2">
              <Award size={17} className="text-[#184a3a]" /> Driver Earnings Leaderboard
            </CardTitle>
            <CardDescription>Today&apos;s cooperative shift ranking by fare collections</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[#edf3f0] pt-1">
            {[...drivers].sort((a, b) => b.earnings - a.earnings).map((d, idx) => (
              <div key={d.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold tabular-nums',
                    idx === 0 ? 'bg-amber-100 text-amber-800' : 'bg-[#eef5f2] text-[#184a3a]',
                  )}>
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="text-[13px] font-bold text-[#102924]">{d.name}</div>
                    <div className="text-[11.5px] text-[#607f76]">{d.unit || 'Unassigned'} · {d.tripsToday} trips</div>
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(d.earnings)}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#edf3f0] pb-4">
            <CardTitle className="flex items-center gap-2">
              <Target size={17} className="text-[#184a3a]" /> Service Performance Targets
            </CardTitle>
            <CardDescription>Live evaluation benchmark readouts against target SLAs</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            {(pilotMetrics?.targets || []).map(t => (
              <div key={t.id} className="rounded-xl border border-[#dfe9e4] bg-[#f8fbfa] p-3.5 text-xs">
                <div className="font-bold text-[#3f6459]">{t.label}</div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <strong className="text-sm font-extrabold text-[#144736] tabular-nums">{t.target}</strong>
                  <span className="rounded-full bg-[#dff3ea] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#144736]">Live: {t.liveValue}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
