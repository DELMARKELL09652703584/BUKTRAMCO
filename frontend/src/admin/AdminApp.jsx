import React, { useMemo, useState } from 'react';
import { AddOrganizationModal } from '@/admin/components/AdminModals.jsx';
import AdminLayout from '@/admin/layouts/AdminLayout.jsx';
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
import SystemBackupPage from '@/admin/pages/SystemBackupPage.jsx';
import UsersManagementPage from '@/admin/pages/UsersManagementPage.jsx';
import VehiclesPage from '@/admin/pages/VehiclesPage.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { downloadCsv } from '@/lib/utils.js';
import './styles/admin.css';

/**
 * Unified BUKTRAMCO Admin & Super Admin Web System consolidating cooperative
 * operations, finance reconciliation, RBAC user/driver/dispatcher CRUD,
 * analytics, audit trail, and database backup recovery in one portal.
 */
export default function AdminApp({ initialTab = 'overview' }) {
  const {
    currentUser, strictAuthMode, adminProfile, stats, activity, fleet, drivers, bookings,
    ledger, remittances, chargingStations, notifications, pilotMetrics, organizations, auditLogs,
    storageMode, wsConnected, reconcileTransaction, createOrganization, pushToast,
  } = useApp();

  const portalRole = strictAuthMode && currentUser?.role ? currentUser.role : (currentUser?.role || adminProfile || 'super_admin');
  const role = currentUser?.role || adminProfile || 'super_admin';
  const canOperateAdmin = hasPermission(portalRole, 'operations.read.own');
  const canReadFinanceOnly = !canOperateAdmin && hasPermission(portalRole, 'payments.read.own');

  const canViewPayments = hasPermission(role, 'payments.read.own');
  const canExportReports = hasPermission(role, 'reports.export.own');
  const canReconcilePayments = hasPermission(role, 'payments.reconcile.own');

  const [tab, setTab] = useState(initialTab);
  const [orgQuery, setOrgQuery] = useState('');
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgRegion, setOrgRegion] = useState('');

  const pendingLedgerCount = useMemo(
    () => (ledger || []).filter(item => item.status === 'pending-verify').length,
    [ledger],
  );
  const pendingRemittancesCount = useMemo(
    () => (remittances || []).filter(r => r.status === 'submitted').length,
    [remittances],
  );

  const visibleOrganizations = useMemo(() => organizations.filter(org =>
    `${org.id} ${org.name} ${org.region}`.toLowerCase().includes(orgQuery.toLowerCase()),
  ), [organizations, orgQuery]);

  if (!canOperateAdmin && canReadFinanceOnly) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-5">
        <FinancePage />
      </div>
    );
  }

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
        storageMode={storageMode}
        wsConnected={wsConnected}
        hasPerm={hasPermission}
        activeTab={tab}
        onSelectTab={setTab}
        canExportReports={canExportReports}
        onExportSummary={exportSummary}
      >
        {tab === 'overview' && (
          <AdminOverviewPage
            stats={stats}
            pilotMetrics={pilotMetrics}
            activity={activity}
            fleet={fleet}
            chargingStations={chargingStations}
            bookings={bookings}
            notifications={notifications}
            ledger={ledger}
            pendingCount={pendingLedgerCount + pendingRemittancesCount}
            canViewPayments={canViewPayments}
            canReconcilePayments={canReconcilePayments}
            onNavigate={setTab}
            onReconcile={reconcileTransaction}
          />
        )}
        {tab === 'map' && <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} tall />}
        {tab === 'analytics' && <AnalyticsReportsPage activity={activity} drivers={drivers} pilotMetrics={pilotMetrics} />}
        {tab === 'bookings' && <BookingsPage />}
        {tab === 'vehicles' && <VehiclesPage />}
        {tab === 'drivers' && <DriversPage />}
        {tab === 'passengers' && <PassengersPage />}
        {tab === 'charging' && <EvChargingPage />}
        {tab === 'areas' && <ServiceAreasPage />}
        {(tab === 'payments' || tab === 'remittance') && (
          <FinancePage
            key={tab === 'remittance' ? 'remittances' : 'ledger'}
            initialTab={tab === 'remittance' ? 'remittances' : 'ledger'}
            embedded
          />
        )}
        {tab === 'users' && <UsersManagementPage title="User Management (All Roles)" />}
        {tab === 'dispatchers' && <UsersManagementPage filterRole="dispatch" title="Dispatcher Management" />}
        {tab === 'organizations' && (
          <OrganizationsPage
            query={orgQuery}
            setQuery={setOrgQuery}
            visibleOrganizations={visibleOrganizations}
            onOpenNewOrg={() => setNewOrgOpen(true)}
          />
        )}
        {tab === 'access' && <RolesPermissionsPage />}
        {tab === 'governance' && <GovernancePage />}
        {tab === 'audit' && <AuditLogsPage auditLogs={auditLogs} />}
        {tab === 'settings' && <SystemBackupPage />}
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
