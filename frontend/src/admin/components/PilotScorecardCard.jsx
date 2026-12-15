import React from 'react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Slide 12 Live Pilot Evaluation Scorecard displaying benchmark KPI targets vs live operational values.
 */
export default function PilotScorecardCard({ pilotMetrics }) {
  return (
    <Card className="admin-surface-card">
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
  );
}
