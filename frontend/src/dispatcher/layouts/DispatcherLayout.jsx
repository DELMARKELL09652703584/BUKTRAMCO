import React from 'react';
import {
  AlertTriangle, CarFront, Clock, FileBarChart2, LifeBuoy, Navigation, Phone, PlusCircle, Radio, Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { cn } from '@/lib/utils.js';

function MetricPill({ icon: Icon, label, value, tone = 'slate' }) {
  const colors = {
    amber: 'border-amber-200/80 bg-amber-50/70 text-amber-900',
    sky: 'border-sky-200/80 bg-sky-50/70 text-sky-900',
    emerald: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900',
    rose: 'border-rose-200/80 bg-rose-50/70 text-rose-900',
    slate: 'border-slate-200 bg-white text-slate-900',
  };
  return (
    <div className={cn('flex items-center gap-2.5 rounded-xl border px-3.5 py-2 shadow-xs', colors[tone] || colors.slate)}>
      <Icon size={15} className="shrink-0 opacity-80" />
      <div className="flex items-baseline gap-2">
        <span className="text-base font-bold tabular-nums">{value}</span>
        <span className="text-xs font-medium opacity-75">{label}</span>
      </div>
    </div>
  );
}

/**
 * Dispatcher workspace shell featuring a slim editorial command bar,
 * compact inline metrics strip, and immediate tab views.
 */
export default function DispatcherLayout({
  manualDispatchFallback,
  onToggleManualFallback,
  onOpenStreetHail,
  onOpenHotline,
  pendingCount,
  activeTripCount,
  availableUnitsCount,
  fleetCount,
  attentionUnitsCount,
  driversCount,
  openSupportCount = 0,
  children,
}) {
  return (
    <div className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/90 pb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[#0b1f3a] sm:text-2xl">
            Dispatch Console
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Assign EV units, monitor live route coverage, and manage hotline or street-hail bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0b1f3a] shadow-xs">
            <Radio size={14} className={manualDispatchFallback ? 'text-amber-600' : 'text-[#2563eb]'} />
            <span>Manual Fallback</span>
            <Switch
              checked={Boolean(manualDispatchFallback)}
              onCheckedChange={onToggleManualFallback}
              aria-label="Toggle manual dispatch fallback"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onOpenStreetHail} className="h-9 rounded-xl border-slate-200 bg-white font-semibold text-[#0b1f3a]">
            <PlusCircle size={14} /> Log Street Hail
          </Button>
          <Button size="sm" onClick={onOpenHotline} className="h-9 rounded-xl bg-[#2563eb] font-semibold text-white hover:bg-[#1d4ed8]">
            <Phone size={14} /> Hotline Booking
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <MetricPill icon={Clock} label="Pending" value={pendingCount} tone="amber" />
        <MetricPill icon={Navigation} label="Active Rides" value={activeTripCount} tone="sky" />
        <MetricPill icon={CarFront} label="Available EVs" value={`${availableUnitsCount} / ${fleetCount}`} tone="emerald" />
        <MetricPill icon={AlertTriangle} label="Charging / Hold" value={attentionUnitsCount} tone="rose" />
      </div>

      <Tabs defaultValue="console" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="console"><Radio size={14} /> Queue &amp; Assignment</TabsTrigger>
          <TabsTrigger value="drivers"><Users size={14} /> Drivers ({driversCount})</TabsTrigger>
          <TabsTrigger value="vehicles"><CarFront size={14} /> Vehicles ({fleetCount})</TabsTrigger>
          <TabsTrigger value="support"><LifeBuoy size={14} /> Support ({openSupportCount})</TabsTrigger>
          <TabsTrigger value="reports"><FileBarChart2 size={14} /> Reports</TabsTrigger>
        </TabsList>

        {children}
      </Tabs>
    </div>
  );
}
