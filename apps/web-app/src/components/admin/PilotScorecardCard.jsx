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
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <Target size={17} />
          </div>
          <div>
            <CardTitle className="text-[#0b1f3a]">Service Performance Benchmarks &amp; SLAs</CardTitle>
            <CardDescription>{pilotMetrics?.pilotScope || 'Valencia City & Malaybalay City · EV Taxi Cooperative Operations'}</CardDescription>
          </div>
        </div>
        <Badge variant="secondary" className="font-semibold">Live SLA Targets</Badge>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {(pilotMetrics?.targets || []).map(item => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/85 bg-slate-50/55 p-4 transition hover:border-blue-200/80 hover:bg-white hover:shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] font-bold text-[#0b1f3a]">{item.label}</span>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/90 tabular-nums">
                  Target: {item.target}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/75 pt-2.5 text-xs">
                <span className="text-slate-500">{item.note}</span>
                <span className="shrink-0 rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-bold text-[#2563eb] tabular-nums">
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
