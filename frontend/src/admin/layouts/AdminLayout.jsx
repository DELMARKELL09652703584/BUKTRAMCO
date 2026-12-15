import React from 'react';
import {
  Activity, BatteryCharging, Building2, CalendarClock, CarFront, Database, Download,
  FileBarChart2, LayoutDashboard, MapPin, MapPinned, Radio, Receipt, Settings, ShieldCheck,
  UserRound, Users, Wallet,
} from 'lucide-react';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

const TAB_SUBTITLES = {
  overview: 'Monitor live fleet readiness, bookings, pending settlements, and quick operational shortcuts.',
  map: 'Inspect live EV positions, zone statuses, and cooperative charging station availability.',
  analytics: 'Compare booking channels, driver earnings leaderboard, and operational benchmarks.',
  bookings: 'Track active and past rides, inspect status timelines, auto-match EVs, or cancel stuck bookings.',
  vehicles: 'Register electric taxi units, verify LTFRB Region X permits, and assign drivers.',
  drivers: 'Add cooperative drivers, assign vehicles, and create or reset their Driver App login credentials.',
  passengers: 'Browse registered riders and ride summaries with RA 10173 privacy-masked contacts.',
  charging: 'Manage active charging sessions, charging bay availability, and vehicle downtime logs.',
  areas: 'Configure Valencia & Malaybalay base flagdowns, per-km fares, and cooperative discount rules.',
  payments: 'Verify Cash & QR Ph trip receipts and maintain an accurate financial ledger.',
  remittance: 'Review and approve shift cash turn-ins submitted by cooperative drivers.',
  users: 'Provision staff, dispatcher, driver, and passenger accounts and manage account access.',
  dispatchers: 'Manage Dispatch Web operators authorized to monitor queues and assign rides.',
  organizations: 'Oversee cooperative tenant workspaces operating under the BUKTRAMCO Mobility OS.',
  access: 'Inspect exact RBAC permissions assigned to every user role across mobile and web portals.',
  governance: 'Verify LTFRB compliance switches, RA 10173 DPO contacts, and operational continuity controls.',
  audit: 'Review timestamped audit records for authentication, dispatch actions, trips, and system changes.',
  settings: 'Export SHA-256 verified database backups, restore snapshots, and inspect infrastructure status.',
};

const NAV_TEMPLATE = [
  {
    label: 'START & INSIGHTS',
    items: [
      { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard, permission: 'operations.read.own' },
      { id: 'map', label: 'Live Fleet Map', icon: MapPinned, permission: 'fleet.read.own' },
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2, permission: 'operations.read.own' },
    ],
  },
  {
    label: 'FLEET & OPERATIONS',
    items: [
      { id: 'bookings', label: 'Bookings & Trips', icon: CalendarClock, permission: 'operations.read.own', badgeKey: 'bookings' },
      { id: 'vehicles', label: 'Vehicles & Fleet', icon: CarFront, permission: 'fleet.read.own' },
      { id: 'drivers', label: 'Drivers & Logins', icon: Users, permission: 'drivers.read.own' },
      { id: 'passengers', label: 'Passengers', icon: UserRound, permission: 'operations.read.own' },
      { id: 'charging', label: 'EV & Charging', icon: BatteryCharging, permission: 'fleet.read.own' },
      { id: 'areas', label: 'Fares & Areas', icon: MapPin, permission: 'operations.read.own' },
    ],
  },
  {
    label: 'FINANCE & SETTLEMENTS',
    items: [
      { id: 'payments', label: 'Payments & Ledger', icon: Wallet, permission: 'payments.read.own' },
      { id: 'remittance', label: 'Driver Remittances', icon: Receipt, permission: 'remittances.read.own', badgeKey: 'remittances', badgeTone: 'amber' },
    ],
  },
  {
    label: 'USERS & SYSTEM ADMIN',
    items: [
      { id: 'users', label: 'User Accounts', icon: Users, permission: 'platform.users.manage' },
      { id: 'dispatchers', label: 'Dispatchers', icon: Radio, permission: 'platform.users.manage' },
      { id: 'organizations', label: 'Organizations', icon: Building2, permission: 'organizations.read.all' },
      { id: 'access', label: 'Roles & Permissions', icon: ShieldCheck, permission: 'platform.overview.read' },
      { id: 'governance', label: 'Compliance & Rules', icon: ShieldCheck, permission: 'operations.read.own' },
      { id: 'audit', label: 'Audit Logs', icon: Activity, permission: 'platform.audit.read' },
      { id: 'settings', label: 'Backup & System', icon: Settings, permission: 'platform.overview.read' },
    ],
  },
];

/**
 * Unified BUKTRAMCO Admin Portal layout shell combining operations, fleet/driver setup,
 * finance oversight, RBAC management, and contextual help subtitles per page.
 */
export default function AdminLayout({
  role,
  adminProfile,
  activeBookingsCount,
  pendingRemittancesCount = 0,
  storageMode,
  wsConnected,
  hasPerm,
  activeTab,
  onSelectTab,
  canExportReports,
  onExportSummary,
  children,
}) {
  const badges = {
    bookings: activeBookingsCount,
    remittances: pendingRemittancesCount,
  };

  const visibleGroups = NAV_TEMPLATE
    .map(group => ({
      ...group,
      items: group.items
        .filter(item => hasPerm(role, item.permission, adminProfile))
        .map(item => (item.badgeKey ? { ...item, badge: badges[item.badgeKey] || 0 } : item)),
    }))
    .filter(group => group.items.length > 0);

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === activeTab)?.label || 'Admin Dashboard';
  const activeSubtitle = TAB_SUBTITLES[activeTab] || TAB_SUBTITLES.overview;

  return (
    <PortalShell
      portalEyebrow="BUKTRAMCO ADMIN PORTAL"
      portalTitle={role === 'super_admin' ? 'Central Control' : role.replace('_', ' ')}
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageEyebrow="ADMIN & OPERATIONS"
      pageTitle={activeTitle}
      pageSubtitle={activeSubtitle}
      headerRight={(
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="hidden gap-2 rounded-xl border-[#d3e4dd] bg-[#f7faf9] px-3 py-1.5 text-xs font-bold text-[#19453a] md:inline-flex">
            <Database size={13} className="text-[#1f7a5c]" />
            {storageMode === 'supabase' ? 'Supabase Live' : 'Local Store'} · {wsConnected ? 'WS Active' : 'WS Sync'}
          </Badge>
          {canExportReports && (
            <Button variant="outline" size="sm" onClick={onExportSummary} className="h-9 rounded-xl font-bold">
              <Download size={14} /> Export CSV
            </Button>
          )}
        </div>
      )}
    >
      {children}
    </PortalShell>
  );
}
