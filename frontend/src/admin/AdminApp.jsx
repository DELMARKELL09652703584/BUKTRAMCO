import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { AddOrganizationModal } from '@/admin/components/AdminModals.jsx';
import AdminLayout from '@/admin/layouts/AdminLayout.jsx';
import { getVisibleAdminTabIds } from '@/admin/adminNav.js';
import AdminOverviewPage from '@/admin/pages/AdminOverviewPage.jsx';
import AnalyticsReportsPage from '@/admin/pages/AnalyticsReportsPage.jsx';
import AuditLogsPage from '@/admin/pages/AuditLogsPage.jsx';
import BookingsPage from '@/admin/pages/BookingsPage.jsx';
import DriversPage from '@/admin/pages/DriversPage.jsx';
import EvChargingPage from '@/admin/pages/EvChargingPage.jsx';
import FinancePage from '@/admin/pages/FinancePage.jsx';
import GovernancePage from '@/admin/pages/GovernancePage.jsx';
import OrganizationsPage from '@/admin/pages/OrganizationsPage.jsx';
import PassengersPage from '@/admin/pages/PassengersPage.jsx';
import RolesPermissionsPage from '@/admin/pages/RolesPermissionsPage.jsx';
import ServiceAreasPage from '@/admin/pages/ServiceAreasPage.jsx';
import SupportTicketsPage from '@/admin/pages/SupportTicketsPage.jsx';
import SystemBackupPage from '@/admin/pages/SystemBackupPage.jsx';
import UsersManagementPage from '@/admin/pages/UsersManagementPage.jsx';
import VehiclesPage from '@/admin/pages/VehiclesPage.jsx';
import { useApp } from '@/app/context.jsx';
import { formatRoleLabel, getEffectiveRole, hasPermission } from '@/app/permissions.js';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { downloadCsv } from '@/lib/utils.js';
import './styles/admin.css';

function defaultTabForRole(role, visibleIds) {
  const preferred = {
    customer_support: 'support',
    fleet_officer: 'vehicles',
    finance: 'payments',
    super_admin: 'overview',
    cooperative_admin: 'overview',
    executive_management: 'overview',
    operations_manager: 'overview',
    management: 'overview',
  };
  const candidate = preferred[role];
  if (candidate && visibleIds.includes(candidate)) return candidate;
  return visibleIds[0] || 'overview';
}

/**
 * Unified BUKTRAMCO Web Admin Portal dynamically rendering role-permitted
 * views across all 8 staff roles in the BUKTRAMCO Access Control Matrix.
 */
export default function AdminApp({ initialTab = null }) {
  const {
    currentUser, strictAuthMode, adminProfile, setAdminProfile, stats, activity, fleet, drivers, bookings,
    ledger, remittances, supportTickets, chargingStations, chargingSessions, downtimeRecords, pilotMetrics, organizations, auditLogs,
    createOrganization, pushToast,
  } = useApp();

  const portalRole = strictAuthMode && currentUser?.role ? currentUser.role : (currentUser?.role || adminProfile || 'super_admin');
  const role = getEffectiveRole(currentUser, adminProfile);
  const canOperateAdmin = hasPermission(portalRole, 'platform.overview.read');

  const canViewPayments = hasPermission(role, 'payments.read.own');
  const canExportReports = hasPermission(role, 'reports.export.own');

  const visibleTabIds = useMemo(
    () => getVisibleAdminTabIds(role, hasPermission, adminProfile),
    [role, adminProfile],
  );

  const [tab, setTab] = useState(() => initialTab || defaultTabForRole(role, visibleTabIds));
  const prevRoleRef = useRef(role);
  useEffect(() => {
    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role;
      setTab(defaultTabForRole(role, visibleTabIds));
    }
  }, [role, visibleTabIds]);
  const activeTab = visibleTabIds.includes(tab) ? tab : defaultTabForRole(role, visibleTabIds);

  const [orgQuery, setOrgQuery] = useState('');
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgRegion, setOrgRegion] = useState('');

  const pendingRemittancesCount = useMemo(
    () => (remittances || []).filter(r => r.status === 'submitted').length,
    [remittances],
  );
  const openSupportCount = useMemo(
    () => (supportTickets || []).filter(t => ['open', 'in-review', 'escalated'].includes(t.status)).length,
    [supportTickets],
  );

  const visibleOrganizations = useMemo(() => organizations.filter(org =>
    `${org.id} ${org.name} ${org.region}`.toLowerCase().includes(orgQuery.toLowerCase()),
  ), [organizations, orgQuery]);

  if (!canOperateAdmin) {
    return (
      <div className="mx-auto mt-10 max-w-xl px-4">
        <Alert variant="destructive">
          <AlertDescription>This account does not have access to the Admin Web Portal.</AlertDescription>
        </Alert>
      </div>
    );
  }

  function exportSummary() {
    const columns = ['record_type', 'id', 'status', 'passenger_or_driver', 'pickup', 'dropoff', 'meter_fare_php', 'authorized_discount_php', 'amount_php', 'payment', 'battery_percent', 'range_km'];
    downloadCsv('buktramco-operations', [
      columns,
      ...bookings.map(item => ['booking', item.id, item.status, item.passenger, item.pickup, item.dropoff, item.meterFare ?? item.fare, item.discount || 0, item.fare, item.payment, '', '']),
      ...fleet.map(item => ['vehicle', item.id, item.status, item.driver, item.location, '', '', '', '', '', item.battery, item.rangeKm]),
      ...(canViewPayments ? ledger.map(item => ['payment', item.id, item.status, item.driver, item.trip, '', item.meterFare ?? item.amount, item.discount || 0, item.amount, item.method, '', '']) : []),
    ]);
    pushToast('Operations summary downloaded as CSV.');
  }

  async function handleCreateOrg(e) {
    e.preventDefault();
    const res = await createOrganization({ name: orgName, region: orgRegion });
    if (res) {
      setOrgName('');
      setOrgRegion('');
      setNewOrgOpen(false);
    }
  }

  return (
    <>
      <AdminLayout
        role={role}
        adminProfile={adminProfile}
        activeBookingsCount={stats.activeBookings}
        pendingRemittancesCount={pendingRemittancesCount}
        openSupportCount={openSupportCount}
        hasPerm={hasPermission}
        activeTab={activeTab}
        onSelectTab={setTab}
        canExportReports={canExportReports}
        onExportSummary={exportSummary}
      >
        {currentUser?.role && role !== currentUser.role && (
          <Alert className="mb-4 rounded-2xl border-blue-200 bg-[#eff6ff]">
            <Eye className="h-4 w-4 text-[#2563eb]" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#0b1f3a]">
              <span>
                <strong>Role View Preview:</strong> Viewing portal as <strong>{formatRoleLabel(role)}</strong> (signed in as {currentUser.email}).
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAdminProfile(currentUser.role)}
                className="h-7 rounded-lg border-blue-200 bg-white px-2.5 text-[11px] font-semibold text-[#2563eb]"
              >
                Back to {formatRoleLabel(currentUser.role)}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {role === 'executive_management' && (
          <Alert className="mb-4 rounded-2xl border-sky-200 bg-sky-50/75">
            <Eye className="h-4 w-4 text-[#2563eb]" />
            <AlertDescription className="text-xs font-medium text-[#0b1f3a]">
              <strong>Executive Oversight (View-Only Mode):</strong> Dashboard KPIs, fleet statuses, trip history, financial ledgers, remittances, and SLA analytics are open for inspection.
            </AlertDescription>
          </Alert>
        )}

        {activeTab === 'overview' && (
          <AdminOverviewPage
            role={role}
            stats={stats}
            pilotMetrics={pilotMetrics}
            activity={activity}
            fleet={fleet}
            bookings={bookings}
            ledger={ledger}
            pendingRemittancesCount={pendingRemittancesCount}
            openSupportCount={openSupportCount}
            canViewPayments={canViewPayments}
            onNavigate={setTab}
          />
        )}
        {activeTab === 'map' && <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} bookings={bookings} tall />}
        {activeTab === 'analytics' && (
          <AnalyticsReportsPage
            role={role}
            activity={activity}
            drivers={drivers}
            bookings={bookings}
            ledger={ledger}
            chargingSessions={chargingSessions}
            downtimeRecords={downtimeRecords}
            supportTickets={supportTickets}
            canViewPayments={canViewPayments}
            pilotMetrics={pilotMetrics}
          />
        )}
        {activeTab === 'bookings' && <BookingsPage />}
        {activeTab === 'vehicles' && <VehiclesPage />}
        {activeTab === 'drivers' && <DriversPage />}
        {activeTab === 'passengers' && <PassengersPage />}
        {activeTab === 'charging' && <EvChargingPage />}
        {activeTab === 'areas' && <ServiceAreasPage />}
        {(activeTab === 'payments' || activeTab === 'remittance') && (
          <FinancePage
            key={activeTab === 'remittance' ? 'remittances' : 'ledger'}
            initialTab={activeTab === 'remittance' ? 'remittances' : 'ledger'}
            embedded
          />
        )}
        {activeTab === 'support' && <SupportTicketsPage />}
        {activeTab === 'users' && <UsersManagementPage title="Staff & User Accounts" />}
        {activeTab === 'dispatchers' && <UsersManagementPage filterRole="dispatch" title="Dispatch Team Management" />}
        {activeTab === 'organizations' && (
          <OrganizationsPage
            query={orgQuery}
            setQuery={setOrgQuery}
            visibleOrganizations={visibleOrganizations}
            onOpenNewOrg={() => setNewOrgOpen(true)}
          />
        )}
        {activeTab === 'access' && <RolesPermissionsPage />}
        {activeTab === 'governance' && <GovernancePage onOpenAudit={() => setTab('audit')} />}
        {activeTab === 'audit' && <AuditLogsPage auditLogs={auditLogs} />}
        {activeTab === 'settings' && <SystemBackupPage />}
      </AdminLayout>

      <AddOrganizationModal
        open={newOrgOpen}
        onOpenChange={setNewOrgOpen}
        orgName={orgName}
        setOrgName={setOrgName}
        orgRegion={orgRegion}
        setOrgRegion={setOrgRegion}
        onSubmit={handleCreateOrg}
      />
    </>
  );
}
