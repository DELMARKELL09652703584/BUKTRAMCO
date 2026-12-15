import React from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Seven-day booking activity area chart comparing digital app bookings vs street-hail volume.
 */
export default function BookingActivityCard({ activity }) {
  return (
    <Card className="admin-surface-card">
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
  );
}
