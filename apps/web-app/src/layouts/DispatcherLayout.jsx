import React from 'react';
import {
  AlertTriangle, CarFront, Clock, FileBarChart2, LifeBuoy, Navigation, Phone, PlusCircle, Radio, Users,
} from 'lucide-react';
import TopBar from '@/layouts/TopBar.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { cn } from '@/lib/utils.js';

function MetricPill({ icon: Icon, label, value, tone = 'zinc' }) {
  const valueTone = {
    amber: 'text-amber-700',
    emerald: 'text-emerald-700',
    rose: 'text-rose-600',
    zinc: 'text-zinc-950',
  };
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white px-4 py-3">
      <div>
        <div className="text-[12.5px] font-medium text-zinc-500">{label}</div>
        <div className={cn('mt-1 text-2xl font-bold tracking-[-0.03em] tabular-nums', valueTone[tone] || valueTone.zinc)}>
          {value}
        </div>
      </div>
      <Icon size={16} className="shrink-0 text-zinc-400" />
    </div>
  );
}

/**
 * Dispatcher workspace shell styled with the unified monochrome-zinc shadcn topbar & card system.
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
    <div className="flex min-h-dvh flex-col bg-white text-zinc-950">
      <TopBar showBrand />

      <main className="mx-auto w-full max-w-[1520px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-[22px]">
              Dispatch Console
            </h1>
            <p className="mt-0.5 text-[13px] text-zinc-500">
              Assign range-verified EV units, monitor live route coverage, and handle hotline or street-hail bookings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-[12.5px] font-medium text-zinc-800">
              <Radio size={14} className={manualDispatchFallback ? 'text-amber-600' : 'text-zinc-500'} />
              <span>Manual Fallback</span>
              <Switch
                checked={Boolean(manualDispatchFallback)}
                onCheckedChange={onToggleManualFallback}
                aria-label="Toggle manual dispatch fallback"
              />
            </div>
            <Button variant="outline" size="sm" onClick={onOpenStreetHail} className="h-9 rounded-lg border-zinc-200 bg-white text-[13px] font-medium text-zinc-800 hover:bg-zinc-50">
              <PlusCircle size={14} /> Street Hail
            </Button>
            <Button size="sm" onClick={onOpenHotline} className="h-9 rounded-lg bg-[#2c63ea] text-[13px] font-medium text-white hover:bg-[#1f51cf]">
              <Phone size={14} /> Hotline Booking
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricPill icon={Clock} label="Pending Queue" value={pendingCount} tone={pendingCount > 0 ? 'amber' : 'zinc'} />
          <MetricPill icon={Navigation} label="Active Rides" value={activeTripCount} tone="zinc" />
          <MetricPill icon={CarFront} label="Available EVs" value={`${availableUnitsCount} / ${fleetCount}`} tone="emerald" />
          <MetricPill icon={AlertTriangle} label="Charging / Hold" value={attentionUnitsCount} tone={attentionUnitsCount > 0 ? 'rose' : 'zinc'} />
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
      </main>
    </div>
  );
}
