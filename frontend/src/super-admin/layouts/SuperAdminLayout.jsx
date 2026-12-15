import React from 'react';
import {
  Activity, BatteryCharging, Building2, CalendarClock, CarFront, Database, FileBarChart2,
  LayoutDashboard, MapPin, Radio, Settings, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Badge } from '@/components/ui/badge.jsx';

const SUPER_ADMIN_GROUPS = [
  {
    label: 'PLATFORM & USERS',
    items: [
      { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard },
      { id: 'organizations', label: 'Organizations', icon: Building2 },
      { id: 'users', label: 'User Management', icon: Users },
      { id: 'drivers', label: 'Driver Management', icon: CarFront },
      { id: 'dispatchers', label: 'Dispatcher Management', icon: Radio },
      { id: 'access', label: 'Roles & Permissions', icon: ShieldCheck },
    ],
  },
  {
    label: 'FLEET & OPERATIONS',
    items: [
      { id: 'vehicles', label: 'Vehicle & Fleet Mgmt', icon: CarFront },
      { id: 'bookings', label: 'Booking & Trip Mgmt', icon: CalendarClock },
      { id: 'ev', label: 'EV & Charging Mgmt', icon: BatteryCharging },
    ],
  },
  {
    label: 'FINANCE & FARES',
    items: [
      { id: 'fares', label: 'Fare & Discount Mgmt', icon: MapPin },
      { id: 'finance', label: 'Payments, Ledger & Recon', icon: Wallet },
    ],
  },
  {
    label: 'SYSTEM & GOVERNANCE',
    items: [
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2 },
      { id: 'audit', label: 'Audit Logs', icon: Activity },
      { id: 'settings', label: 'System Settings & Backup', icon: Settings },
    ],
  },
];

/**
 * Super Admin Web System layout shell with 4 categorized platform sidebar groups
 * and live database / WebSocket status indicator.
 */
export default function SuperAdminLayout({
  activeSection,
  onSelectSection,
  storageMode,
  wsConnected,
  children,
}) {
  const activeTitle = SUPER_ADMIN_GROUPS.flatMap(g => g.items).find(i => i.id === activeSection)?.label || 'Super Admin Console';

  return (
    <PortalShell
      portalEyebrow="SUPER ADMIN WEB SYSTEM"
      portalTitle="Central Control"
      groups={SUPER_ADMIN_GROUPS}
      activeId={activeSection}
      onSelect={onSelectSection}
      pageEyebrow="SUPER ADMIN WEB SYSTEM"
      pageTitle={activeTitle}
      pageSubtitle="Platform governance, user/driver/dispatcher CRUD, fleet & fare policies, ledger reconciliation, analytics, audit logs & backup recovery."
      headerRight={(
        <Badge variant="outline" className="gap-2 rounded-xl border-[#d3e4dd] bg-[#f7faf9] px-3.5 py-2 text-xs font-bold text-[#19453a]">
          <Database size={14} className="text-[#1f7a5c]" />
          {storageMode === 'supabase' ? 'Supabase Live' : 'Local Store'} · {wsConnected ? 'WS Active' : 'WS Sync'}
        </Badge>
      )}
    >
      {children}
    </PortalShell>
  );
}
