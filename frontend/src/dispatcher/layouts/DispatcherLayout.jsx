import React from 'react';
import {
  AlertTriangle, CarFront, Clock, FileBarChart2, LifeBuoy, Navigation, Phone, PlusCircle, Radio, Users,
} from 'lucide-react';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';

/**
 * Dispatcher workspace layout shell containing the command header, live dispatch KPIs,
 * and tab strip across queue/Range Guard, drivers, vehicles, and reports.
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
      <div className="dispatcher-command-header flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f4ee] px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.14em] text-[#144736]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            WORKSPACE 03 · DISPATCH WEB SYSTEM
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#102924] sm:text-[28px]">
            Dispatch command center
          </h1>
          <p className="mt-1 text-xs text-[#607f76] sm:text-sm">
            Booking queue, manual &amp; automatic matching, EV Range Guard, driver/vehicle monitoring, hotline/street-hail entry &amp; operational reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-950/[0.08] bg-[#f7faf9] px-3 py-2 text-xs font-bold text-[#456a62]">
            <Radio size={14} className={manualDispatchFallback ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Manual fallback</span>
            <Switch
              checked={Boolean(manualDispatchFallback)}
              onCheckedChange={onToggleManualFallback}
              aria-label="Toggle manual dispatch fallback"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onOpenStreetHail} className="h-9 rounded-xl font-bold">
            <PlusCircle size={14} /> Log street hail
          </Button>
          <Button size="sm" onClick={onOpenHotline} className="h-9 rounded-xl font-bold">
            <Phone size={14} /> New hotline booking
          </Button>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Clock} label="Pending queue" value={pendingCount} note="Awaiting response or dispatch" tone="amber" />
        <PortalStatCard icon={Navigation} label="Active rides" value={activeTripCount} note="Confirmed / en route / in progress" tone="sky" />
        <PortalStatCard icon={CarFront} label="Available EVs" value={`${availableUnitsCount} / ${fleetCount}`} note="Ready for corridor assignment" tone="emerald" />
        <PortalStatCard icon={AlertTriangle} label="Charging / hold" value={attentionUnitsCount} note="Charging, low battery or downtime" tone="rose" />
      </div>

      <Tabs defaultValue="console" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="console"><Radio size={14} /> Dispatch &amp; Range Guard</TabsTrigger>
          <TabsTrigger value="drivers"><Users size={14} /> Driver Monitoring ({driversCount})</TabsTrigger>
          <TabsTrigger value="vehicles"><CarFront size={14} /> Vehicle Monitoring ({fleetCount})</TabsTrigger>
          <TabsTrigger value="support"><LifeBuoy size={14} /> Support ({openSupportCount})</TabsTrigger>
          <TabsTrigger value="reports"><FileBarChart2 size={14} /> Operational Reports</TabsTrigger>
        </TabsList>

        {children}
      </Tabs>
    </div>
  );
}
