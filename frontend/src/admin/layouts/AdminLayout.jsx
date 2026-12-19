import React from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ADMIN_NAV_TEMPLATE,
  ADMIN_TAB_SUBTITLES,
  isAdminNavItemAllowed,
} from '@/admin/adminNav.js';
import { formatRoleLabel } from '@/app/permissions.js';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Button } from '@/components/ui/button.jsx';

const ROLE_HINTS = {
  super_admin: 'Technical infrastructure, tenants, gateways & licensing',
  cooperative_admin: 'Full cooperative operations, staff accounts & oversight',
  executive_management: 'Read-only board view across fleet, trips & finances',
  operations_manager: 'Daily fleet dispatch, drivers, EVs & support',
  finance: 'Cash & QR Ph ledger, driver remittances & refunds',
  fleet_officer: 'EV units, charging hubs, odometer & repairs',
  customer_support: 'Passenger & driver support tickets & inquiries',
  dispatch: 'Live booking queue, matching & corridor monitoring',
};

/**
 * Unified BUKTRAMCO Web Admin Portal layout filtering sidebar groups dynamically
 * against the 10-Role BUKTRAMCO RBAC Access Matrix.
 */
export default function AdminLayout({
  role,
  adminProfile,
  activeBookingsCount,
  pendingRemittancesCount = 0,
  openSupportCount = 0,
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
    support: openSupportCount,
  };

  const visibleGroups = ADMIN_NAV_TEMPLATE
    .map(group => ({
      ...group,
      items: group.items
        .filter(item => isAdminNavItemAllowed(role, item, hasPerm, adminProfile))
        .map(item => (item.badgeKey ? { ...item, badge: badges[item.badgeKey] || 0 } : item)),
    }))
    .filter(group => group.items.length > 0);

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === activeTab)?.label || 'Admin Portal';
  const activeSubtitle = ADMIN_TAB_SUBTITLES[activeTab] || ADMIN_TAB_SUBTITLES.overview;

  return (
    <PortalShell
      portalEyebrow="SIGNED IN ROLE"
      portalTitle={formatRoleLabel(role)}
      portalHint={ROLE_HINTS[role] || 'Authorized cooperative portal'}
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageEyebrow={role === 'executive_management' ? 'Executive Read-Only' : 'Admin Portal'}
      pageTitle={activeTitle}
      pageSubtitle={activeSubtitle}
      headerRight={canExportReports ? (
        <>
          <Button variant="outline" size="sm" onClick={onExportSummary} className="h-9 gap-1.5 rounded-xl border-slate-200 bg-white font-semibold text-[#0b1f3a]">
            <Download size={14} /> Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print?.()} className="h-9 gap-1.5 rounded-xl border-slate-200 bg-white font-semibold text-[#0b1f3a]">
            <Printer size={14} /> Export PDF
          </Button>
        </>
      ) : null}
    >
      {children}
    </PortalShell>
  );
}
