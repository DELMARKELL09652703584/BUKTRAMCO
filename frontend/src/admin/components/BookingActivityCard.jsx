import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Slide 5 seven-day booking activity bar chart comparing Digital App vs Street Hail rides.
 */
export default function BookingActivityCard({ activity = [] }) {
  const totalWeekly = activity.reduce((sum, d) => sum + Number(d.digital || 0) + Number(d.streetHail || 0), 0);

  return (
    <Card className="admin-surface-card flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div>
          <CardTitle className="text-[#0b1f3a]">Booking activity</CardTitle>
          <CardDescription>Digital and traditional ride volume</CardDescription>
        </div>
        <Badge variant="secondary" className="shrink-0 font-semibold tabular-nums">
          Last 7 days · {totalWeekly}
        </Badge>
      </CardHeader>
      <CardContent className="flex-1 pt-4">
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activity} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Bar dataKey="digital" name="Digital bookings" fill="#2563eb" radius={[5, 5, 0, 0]} />
              <Bar dataKey="streetHail" name="Street hail" fill="#93c5fd" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
