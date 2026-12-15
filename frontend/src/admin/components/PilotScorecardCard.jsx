import React from 'react';
import { Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Service Performance Benchmarks scorecard displaying SLA targets vs live operational values.
 */
export default function PilotScorecardCard({ pilotMetrics }) {
  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Target size={16} className="text-[#184a3a]" /> Service Performance Benchmarks &amp; SLAs
          </CardTitle>
          <CardDescription>{pilotMetrics?.pilotScope || 'Valencia City & Malaybalay City · EV Taxi Cooperative Operations'}</CardDescription>
        </div>
        <Badge variant="success" className="font-bold">Live SLA Targets</Badge>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {(pilotMetrics?.targets || []).map(item => (
            <div key={item.id} className="flex flex-col justify-between rounded-xl border border-[#dfe9e4] bg-[#f8fbfa] p-4">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] font-bold text-[#14372e]">{item.label}</span>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#144736] ring-1 ring-emerald-950/10 tabular-nums">
                  Target: {item.target}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e7f0ec] pt-2.5 text-xs">
                <span className="text-[#5d7d74]">{item.note}</span>
                <span className="shrink-0 rounded-full bg-[#dff3ea] px-2.5 py-0.5 text-[11px] font-extrabold text-[#144736] tabular-nums">
                  Live: {item.liveValue}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
