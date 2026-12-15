import React from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Seven-day booking activity area chart comparing digital app bookings vs street-hail volume.
 */
export default function BookingActivityCard({ activity = [] }) {
  const totalWeekly = activity.reduce((sum, d) => sum + Number(d.digital || 0) + Number(d.streetHail || 0), 0);

  return (
    <Card className="admin-surface-card flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle>Booking Activity (7 Days)</CardTitle>
          <CardDescription>Digital app bookings compared with street-hail volume</CardDescription>
        </div>
        <Badge variant="secondary" className="shrink-0 font-bold tabular-nums">
          {totalWeekly} total rides
        </Badge>
      </CardHeader>
      <CardContent className="flex-1 pt-4">
        <div className="h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activity} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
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
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#55746c' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#55746c' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
              <Area type="monotone" dataKey="digital" name="Digital app" stroke="#184a3a" fill="url(#gDigital)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="streetHail" name="Street hail" stroke="#e6a23c" fill="url(#gStreet)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
