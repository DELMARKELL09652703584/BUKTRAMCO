import React from 'react';
import {
  BatteryCharging, CalendarClock, CarFront, Download, LayoutDashboard, MapPin, MapPinned,
  Receipt, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Button } from '@/components/ui/button.jsx';

const NAV_TEMPLATE = [
  {
    label: 'OVERVIEW',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'operations.read.own' },
      { id: 'map', label: 'Live fleet map', icon: MapPinned, permission: 'fleet.read.own' },
      { id: 'bookings', label: 'Bookings & trips', icon: CalendarClock, permission: 'operations.read.own', useBookingsBadge: true },
    ],
  },
  {
    label: 'FLEET OPERATIONS',
    items: [
      { id: 'vehicles', label: 'Vehicles', icon: CarFront, permission: 'fleet.read.own' },
      { id: 'drivers', label: 'Drivers', icon: Users, permission: 'drivers.read.own' },
      { id: 'charging', label: 'EV & charging', icon: BatteryCharging, permission: 'fleet.read.own' },
      { id: 'areas', label: 'Service areas', icon: MapPin, permission: 'operations.read.own' },
    ],
  },
  {
    label: 'COOPERATIVE',
    items: [
      { id: 'passengers', label: 'Passengers', icon: Users, permission: 'operations.read.own' },
      { id: 'payments', label: 'Payments', icon: Wallet, permission: 'payments.read.own' },
      { id: 'remittance', label: 'Remittance', icon: Receipt, permission: 'remittances.read.own' },
      { id: 'governance', label: 'Governance & audit', icon: ShieldCheck, permission: 'operations.read.own' },
    ],
  },
];

/**
 * Cooperative Admin Portal layout shell with permission-filtered navigation
 * groups and an optional operations summary CSV export action.
 */
export default function AdminLayout({
  role,
  adminProfile,
  activeBookingsCount,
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
        .filter(item => hasPerm(role, item.permission) || hasPerm('admin-client', item.permission, adminProfile))
        .map(item => (item.useBookingsBadge ? { ...item, badge: activeBookingsCount } : item)),
    }))
    .filter(group => group.items.length > 0);

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === activeTab)?.label || 'Operations overview';

  return (
    <PortalShell
      portalEyebrow="COOPERATIVE PORTAL"
      portalTitle={role}
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageEyebrow="OPERATIONS / BUKTRAMCO"
      pageTitle={activeTitle}
      pageSubtitle="Real-time cooperative visibility across fleet, dispatch, EV charging, and financial settlement."
      headerRight={canExportReports ? (
        <Button variant="outline" size="sm" onClick={onExportSummary} className="h-9 rounded-xl font-bold">
          <Download size={14} /> Export summary CSV
        </Button>
      ) : null}
    >
      {children}
    </PortalShell>
  );
}
