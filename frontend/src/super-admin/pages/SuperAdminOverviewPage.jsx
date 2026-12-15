import React from 'react';
import { Building2, CarFront, Users, Wallet } from 'lucide-react';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { peso } from '@/lib/utils.js';
import BackendStackCard from '@/super-admin/components/BackendStackCard.jsx';
import OrganizationsCard from '@/super-admin/components/OrganizationsCard.jsx';

/**
 * Top-level Super Admin dashboard overview combining KPIs, cooperative directory preview,
 * and Central Backend Stack summary.
 */
export default function SuperAdminOverviewPage({
  organizations,
  stats,
  appSurface,
  storageMode,
  onNavigate,
  onSwitchWorkspace,
}) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <PortalStatCard icon={Building2} label="Organizations" value={organizations.length} note="Multi-tenant directory" tone="emerald" />
        <PortalStatCard icon={CarFront} label="Active EV fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note="BUKTRAMCO pilot units" tone="emerald" />
        <PortalStatCard icon={Users} label="Active bookings" value={stats.activeBookings} note={`${stats.completedCount} completed trips`} tone="sky" />
        <PortalStatCard icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Phase I Cash & QR Ph" tone="emerald" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
        <OrganizationsCard
          organizations={organizations}
          appSurface={appSurface}
          onViewDirectory={() => onNavigate('organizations')}
          onSwitchWorkspace={onSwitchWorkspace}
        />

        <BackendStackCard
          storageMode={storageMode}
          onOpenSettings={() => onNavigate('settings')}
        />
      </div>
    </div>
  );
}
