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
            BUKTRAMCO · DISPATCH OPERATIONS DESK
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0f2922] sm:text-[26px]">
            Dispatch Command Center
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#58786f]">
            Manage live ride queues, automated EV Range Guard matching, driver &amp; fleet monitoring, hotline/street-hail entries, and operational SLA reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9.5 items-center gap-2 rounded-xl border border-[#dce8e3] bg-[#f7faf9] px-3 text-xs font-bold text-[#355a50]">
            <Radio size={14} className={manualDispatchFallback ? 'text-amber-600' : 'text-emerald-600'} />
            <span>Manual Fallback</span>
            <Switch
              checked={Boolean(manualDispatchFallback)}
              onCheckedChange={onToggleManualFallback}
              aria-label="Toggle manual dispatch fallback"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onOpenStreetHail} className="h-9.5 rounded-xl font-bold">
            <PlusCircle size={14} /> Log Street Hail
          </Button>
          <Button size="sm" onClick={onOpenHotline} className="h-9.5 rounded-xl font-bold">
            <Phone size={14} /> New Hotline Booking
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStatCard icon={Clock} label="Pending Queue" value={pendingCount} note="Awaiting response or dispatch" tone="amber" />
        <PortalStatCard icon={Navigation} label="Active Rides" value={activeTripCount} note="Confirmed / en route / in progress" tone="sky" />
        <PortalStatCard icon={CarFront} label="Available EVs" value={`${availableUnitsCount} / ${fleetCount}`} note="Ready for corridor assignment" tone="emerald" />
        <PortalStatCard icon={AlertTriangle} label="Charging / Hold" value={attentionUnitsCount} note="Charging, low battery, or service" tone="rose" />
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
