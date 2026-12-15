import React from 'react';
import {
  Activity, BatteryCharging, Building2, CalendarClock, CarFront, Database, Download,
  FileBarChart2, LayoutDashboard, MapPin, MapPinned, Radio, Receipt, Settings, ShieldCheck,
  Users, Wallet,
} from 'lucide-react';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

const NAV_TEMPLATE = [
  {
    label: 'OVERVIEW & ANALYTICS',
    items: [
      { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard, permission: 'operations.read.own' },
      { id: 'map', label: 'Live Fleet Map', icon: MapPinned, permission: 'fleet.read.own' },
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2, permission: 'operations.read.own' },
    ],
  },
  {
    label: 'FLEET & OPERATIONS',
    items: [
      { id: 'bookings', label: 'Bookings & Trips', icon: CalendarClock, permission: 'operations.read.own', useBookingsBadge: true },
      { id: 'vehicles', label: 'Vehicle & Fleet Mgmt', icon: CarFront, permission: 'fleet.read.own' },
      { id: 'drivers', label: 'Driver Management', icon: Users, permission: 'drivers.read.own' },
      { id: 'passengers', label: 'Passengers', icon: Users, permission: 'operations.read.own' },
      { id: 'charging', label: 'EV & Charging Mgmt', icon: BatteryCharging, permission: 'fleet.read.own' },
      { id: 'areas', label: 'Fares & Service Areas', icon: MapPin, permission: 'operations.read.own' },
    ],
  },
  {
    label: 'FINANCE & SETTLEMENT',
    items: [
      { id: 'payments', label: 'Payments & Ledger', icon: Wallet, permission: 'payments.read.own' },
      { id: 'remittance', label: 'Remittances', icon: Receipt, permission: 'remittances.read.own' },
    ],
  },
  {
    label: 'USERS, ACCESS & SYSTEM',
    items: [
      { id: 'users', label: 'User Management', icon: Users, permission: 'platform.users.manage' },
      { id: 'dispatchers', label: 'Dispatcher Mgmt', icon: Radio, permission: 'platform.users.manage' },
      { id: 'organizations', label: 'Organizations', icon: Building2, permission: 'organizations.read.all' },
      { id: 'access', label: 'Roles & Permissions', icon: ShieldCheck, permission: 'platform.overview.read' },
      { id: 'governance', label: 'Governance & Compliance', icon: ShieldCheck, permission: 'operations.read.own' },
      { id: 'audit', label: 'Audit Logs', icon: Activity, permission: 'platform.audit.read' },
      { id: 'settings', label: 'System & Backup', icon: Settings, permission: 'platform.overview.read' },
    ],
  },
];

/**
 * Unified Cooperative Admin & Super Admin layout shell combining operations,
 * fleet/driver management, finance reconciliation, RBAC administration, and backup recovery.
 */
export default function AdminLayout({
  role,
  adminProfile,
  activeBookingsCount,
  storageMode,
  wsConnected,
  hasPerm,
  activeTab,
  onSelectTab,
  canExportReports,
  onExportSummary,
  children,
}) {
  const visibleGroups = NAV_TEMPLATE
    .map(group => ({
      ...group,
      items: group.items
        .filter(item => hasPerm(role, item.permission, adminProfile))
        .map(item => (item.useBookingsBadge ? { ...item, badge: activeBookingsCount } : item)),
    }))
    .filter(group => group.items.length > 0);

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === activeTab)?.label || 'Admin Dashboard';

  return (
    <PortalShell
      portalEyebrow="BUKTRAMCO ADMIN PORTAL"
      portalTitle={role === 'super_admin' ? 'Central Control' : role}
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageEyebrow="ADMIN & OPERATIONS CONTROL"
      pageTitle={activeTitle}
      pageSubtitle="Unified cooperative fleet, user & driver provisioning, fare governance, financial ledger, analytics, audit logs & backup recovery."
      headerRight={(
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="hidden gap-2 rounded-xl border-[#d3e4dd] bg-[#f7faf9] px-3 py-1.5 text-xs font-bold text-[#19453a] md:inline-flex">
            <Database size={13} className="text-[#1f7a5c]" />
            {storageMode === 'supabase' ? 'Supabase Live' : 'Local Store'} · {wsConnected ? 'WS Active' : 'WS Sync'}
          </Badge>
          {canExportReports && (
            <Button variant="outline" size="sm" onClick={onExportSummary} className="h-9 rounded-xl font-bold">
              <Download size={14} /> Export summary CSV
            </Button>
          )}
        </div>
      )}
    >
      {children}
    </PortalShell>
  );
}
