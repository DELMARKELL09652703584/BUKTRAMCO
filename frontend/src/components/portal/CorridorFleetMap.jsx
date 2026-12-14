import React from 'react';
import { BatteryCharging, CarFront } from 'lucide-react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Unified Sayre Highway live EV fleet and charging hub map shared between
 * Admin Dashboard and Dispatch Web System.
 */
export default function CorridorFleetMap({
  fleet = [],
  chargingStations = [],
  tall = false,
  title = 'Live fleet overview',
  description = 'Sayre Highway service corridor & charging hubs',
  badgeText = 'Telemetry active',
  rightTag,
}) {
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {rightTag ? (
          <span className="rounded-full bg-[#eef5f2] px-3 py-1 text-xs font-bold text-[#4e6e65]">
            {rightTag}
          </span>
        ) : (
          <Badge variant="success" className="gap-1.5 font-bold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
            {badgeText}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className={cn('relative overflow-hidden rounded-xl border border-emerald-950/[0.08] bg-[#ecf3ef]', tall ? 'h-[440px]' : 'h-[260px]')}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <defs>
              <pattern id="portal-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#d9e7e0" strokeWidth="0.3" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="#edf3f0" />
            <rect width="100" height="100" fill="url(#portal-grid)" />

            {/* Soft valley greens */}
            <path d="M 0 0 L 34 0 C 28 18, 18 28, 0 35 Z" fill="#d9ece1" />
            <path d="M 74 34 C 85 30, 94 42, 100 54 L 100 100 L 72 100 C 66 80, 68 55, 74 34 Z" fill="#dceee4" />

            {/* Pulangi River */}
            <path d="M 76 0 C 73 22, 82 38, 71 58 S 79 82, 73 100" fill="none" stroke="#c3e0ea" strokeWidth="2.8" />

            {/* Local Roads */}
            <g stroke="#ffffff" strokeWidth="1.5" opacity="0.92">
              <path d="M 20 20 L 45 50 L 40 90" fill="none" />
              <line x1="50" y1="10" x2="50" y2="90" />
              <line x1="5" y1="50" x2="95" y2="50" />
            </g>

            {/* Sayre Highway Arterial */}
            <path d="M 10 72 C 25 60, 36 54, 50 45 S 75 28, 92 18" fill="none" stroke="#ffffff" strokeWidth="4.4" strokeLinecap="round" />
            <path d="M 10 72 C 25 60, 36 54, 50 45 S 75 28, 92 18" fill="none" stroke="#f7d98e" strokeWidth="2.2" strokeLinecap="round" />

            <text x="14" y="18" fontSize="3.2" fontWeight="800" letterSpacing="0.4" fill="#68887e">MALAYBALAY</text>
            <text x="58" y="68" fontSize="3.2" fontWeight="800" letterSpacing="0.4" fill="#68887e">VALENCIA</text>
            <text x="32" y="86" fontSize="2.7" fontWeight="700" letterSpacing="0.3" fill="#7d9890">MARAMAG (PHASE II)</text>
            <text x="74" y="40" fontSize="2.3" fill="#749eb2" fontStyle="italic">Pulangi River</text>
          </svg>

          {/* Charging Hubs */}
          {chargingStations.map(st => (
            <div
              key={st.id}
              title={`${st.name} (${st.availableBays}/${st.totalBays} bays free)`}
              className="group absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${st.lng}%`, top: `${st.lat}%` }}
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-white bg-amber-500 text-white shadow-sm">
                <BatteryCharging size={12} />
              </div>
              <div className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#12332c] px-2.5 py-1 text-[10px] font-semibold text-white shadow-md group-hover:block">
                {st.name} · {st.availableBays}/{st.totalBays} bays
              </div>
            </div>
          ))}

          {/* Fleet EV Pins */}
          {fleet.map(v => {
            const toneClass = v.status === 'available'
              ? 'bg-emerald-600'
              : v.status === 'on-trip' || v.status === 'assigned'
                ? 'bg-sky-600'
                : v.status === 'charging'
                  ? 'bg-amber-500'
                  : v.status === 'low-battery' || v.status === 'maintenance'
                    ? 'bg-rose-500'
                    : 'bg-slate-400';

            return (
              <div
                key={v.id}
                className="group absolute -translate-x-1/2 -translate-y-full"
                style={{ left: `${v.lng}%`, top: `${v.lat}%` }}
              >
                <div className={cn('relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform group-hover:scale-110', toneClass)}>
                  <CarFront size={13} />
                </div>
                <div className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#12332c] px-2.5 py-1 text-[10px] font-semibold text-white shadow-md group-hover:block">
                  {v.id} · {v.battery}% · {v.rangeKm} km · {v.driver}
                </div>
              </div>
            );
          })}

          {/* Legend */}
          <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-950/[0.08] bg-white/95 px-3 py-1.5 text-[10.5px] font-bold text-[#47685e] shadow-sm backdrop-blur-sm">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" />Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-600" />On trip</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Charging</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" />Attention</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
