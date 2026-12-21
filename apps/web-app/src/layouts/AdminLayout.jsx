import React from 'react';
import { Calendar, Download, Printer } from 'lucide-react';
import {
  ADMIN_NAV_TEMPLATE,
  ADMIN_TAB_SUBTITLES,
  isAdminNavItemAllowed,
} from '@/app/adminNav.js';
import PortalShell from '@/layouts/PortalShell.jsx';
import { Button } from '@/components/ui/button.jsx';

function formatCurrentRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 27 * 86400000);
  const fmt = d => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${fmt(start)} - ${fmt(end)}`;
}

/**
 * Unified BUKTRAMCO Web Portal layout filtering sidebar groups dynamically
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

  const activeTitle = visibleGroups.flatMap(g => g.items).find(i => i.id === activeTab)?.label || 'Dashboard';
  const activeSubtitle = ADMIN_TAB_SUBTITLES[activeTab] || ADMIN_TAB_SUBTITLES.overview;

  return (
    <PortalShell
      groups={visibleGroups}
      activeId={activeTab}
      onSelect={onSelectTab}
      pageTitle={activeTitle}
      pageSubtitle={activeSubtitle}
      headerRight={
        <>
          <div className="hidden h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-[12.5px] font-medium text-zinc-700 sm:inline-flex">
            <Calendar size={14} className="text-zinc-500" />
            <span className="tabular-nums">{formatCurrentRange()}</span>
          </div>
          {canExportReports && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print?.()}
                className="h-9 gap-1.5 rounded-lg border-zinc-200 bg-white text-[13px] font-medium text-zinc-800 hover:bg-zinc-50"
              >
                <Printer size={14} /> Print
              </Button>
              <Button
                size="sm"
                onClick={onExportSummary}
                className="h-9 gap-1.5 rounded-lg bg-[#2c63ea] text-[13px] font-medium text-white hover:bg-[#1f51cf]"
              >
                <Download size={14} /> Export
              </Button>
            </>
          )}
        </>
      }
    >
      {children}
    </PortalShell>
  );
}
