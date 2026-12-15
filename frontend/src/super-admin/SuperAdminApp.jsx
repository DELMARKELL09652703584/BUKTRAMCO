import { useMemo, useState } from 'react';
import BookingsPage from '@/admin/pages/BookingsPage.jsx';
import DriversPage from '@/admin/pages/DriversPage.jsx';
import EvChargingPage from '@/admin/pages/EvChargingPage.jsx';
import FinancePage from '@/admin/pages/FinancePage.jsx';
import ServiceAreasPage from '@/admin/pages/ServiceAreasPage.jsx';
import VehiclesPage from '@/admin/pages/VehiclesPage.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { AddOrganizationModal } from '@/super-admin/components/SuperAdminModals.jsx';
import SuperAdminLayout from '@/super-admin/layouts/SuperAdminLayout.jsx';
import AnalyticsReportsPage from '@/super-admin/pages/AnalyticsReportsPage.jsx';
import AuditLogsPage from '@/super-admin/pages/AuditLogsPage.jsx';
import OrganizationsPage from '@/super-admin/pages/OrganizationsPage.jsx';
import RolesPermissionsPage from '@/super-admin/pages/RolesPermissionsPage.jsx';
import SuperAdminOverviewPage from '@/super-admin/pages/SuperAdminOverviewPage.jsx';
import SystemBackupPage from '@/super-admin/pages/SystemBackupPage.jsx';
import UsersManagementPage from '@/super-admin/pages/UsersManagementPage.jsx';
import './styles/super-admin.css';

/**
 * Super Admin Web System portal overseeing multi-tenant cooperatives,
 * RBAC user accounts, fleet/booking operations, finance reconciliation,
 * platform analytics, immutable audit logs, and database backup recovery.
 */
export default function SuperAdminApp() {
  const {
    appSurface, currentUser, strictAuthMode, organizations, auditLogs, storageMode, wsConnected,
    activity, drivers, stats, pilotMetrics, setWorkspace, createOrganization,
  } = useApp();

  const [section, setSection] = useState('overview');
  const [query, setQuery] = useState('');
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgRegion, setOrgRegion] = useState('');

  const role = strictAuthMode && currentUser?.role ? currentUser.role : 'super_admin';
  const canViewPlatform = hasPermission(role, 'platform.overview.read');

  const visibleOrganizations = useMemo(() => organizations.filter(org =>
    `${org.id} ${org.name} ${org.region}`.toLowerCase().includes(query.toLowerCase()),
  ), [organizations, query]);

  if (!canViewPlatform) {
    return (
      <div className="mx-auto mt-10 max-w-xl px-4">
        <Alert variant="destructive">
          <AlertDescription>This account does not have access to the Super Admin Web System.</AlertDescription>
        </Alert>
      </div>
    );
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
      <SuperAdminLayout
        activeSection={section}
        onSelectSection={setSection}
        storageMode={storageMode}
        wsConnected={wsConnected}
      >
        {section === 'overview' && (
          <SuperAdminOverviewPage
            organizations={organizations}
            stats={stats}
            appSurface={appSurface}
            storageMode={storageMode}
            onNavigate={setSection}
            onSwitchWorkspace={setWorkspace}
          />
        )}

        {section === 'organizations' && (
          <OrganizationsPage
            query={query}
            setQuery={setQuery}
            visibleOrganizations={visibleOrganizations}
            onOpenNewOrg={() => setNewOrgOpen(true)}
          />
        )}

        {section === 'users' && <UsersManagementPage title="User Management (All Roles)" />}
        {section === 'drivers' && <DriversPage />}
        {section === 'dispatchers' && <UsersManagementPage filterRole="dispatch" title="Dispatcher Management" />}
        {section === 'access' && <RolesPermissionsPage />}
        {section === 'vehicles' && <VehiclesPage />}
        {section === 'bookings' && <BookingsPage />}
        {section === 'ev' && <EvChargingPage />}
        {section === 'fares' && <ServiceAreasPage />}
        {section === 'finance' && <FinancePage embedded />}
        {section === 'analytics' && <AnalyticsReportsPage activity={activity} drivers={drivers} pilotMetrics={pilotMetrics} />}
        {section === 'audit' && <AuditLogsPage auditLogs={auditLogs} />}
        {section === 'settings' && <SystemBackupPage />}
      </SuperAdminLayout>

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
