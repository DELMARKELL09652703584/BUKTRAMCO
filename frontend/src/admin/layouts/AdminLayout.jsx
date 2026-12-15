import React from 'react';
import { Database, Download } from 'lucide-react';
import {
  ADMIN_NAV_TEMPLATE,
  ADMIN_TAB_SUBTITLES,
  isAdminNavItemAllowed,
} from '@/admin/adminNav.js';
import { formatRoleLabel } from '@/app/permissions.js';
import PortalShell from '@/components/portal/PortalShell.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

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
      portalEyebrow="BUKTRAMCO WEB PORTAL"
      portalTitle={formatRoleLabel(role)}
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageEyebrow={role === 'executive_management' ? 'EXECUTIVE READ-ONLY OVERSIGHT' : 'COOPERATIVE OPERATIONS'}
      pageTitle={activeTitle}
      pageSubtitle={activeSubtitle}
      headerRight={(
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="hidden gap-2 rounded-xl border-[#d3e4dd] bg-[#f7faf9] px-3 py-1.5 text-xs font-bold text-[#19453a] md:inline-flex">
            <Database size={13} className="text-[#1f7a5c]" />
            {storageMode === 'supabase' ? 'Supabase Live' : 'Live API'} · {wsConnected ? 'WS Active' : 'WS Sync'}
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
