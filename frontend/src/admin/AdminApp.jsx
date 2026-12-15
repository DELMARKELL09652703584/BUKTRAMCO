import React from 'react';
import AdminLayout from '@/admin/layouts/AdminLayout.jsx';
import AdminOverviewPage from '@/admin/pages/AdminOverviewPage.jsx';
import BookingsPage from '@/admin/pages/BookingsPage.jsx';
import DriversPage from '@/admin/pages/DriversPage.jsx';
import EvChargingPage from '@/admin/pages/EvChargingPage.jsx';
import FinancePage from '@/admin/pages/FinancePage.jsx';
import GovernancePage from '@/admin/pages/GovernancePage.jsx';
import PassengersPage from '@/admin/pages/PassengersPage.jsx';
import ServiceAreasPage from '@/admin/pages/ServiceAreasPage.jsx';
import VehiclesPage from '@/admin/pages/VehiclesPage.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import CorridorFleetMap from '@/components/portal/CorridorFleetMap.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { csvEscape } from '@/lib/utils.js';
import './styles/admin.css';

/**
 * Cooperative Admin Portal entry routing Management operations views
 * or the standalone Finance reconciliation console based on RBAC permissions.
 */
export default function AdminApp({ initialTab = 'overview' }) {
  const {
    currentUser, strictAuthMode, adminProfile, stats, activity, fleet, bookings,
    ledger, chargingStations, notifications, pilotMetrics, reconcileTransaction, pushToast,
  } = useApp();

  const portalRole = strictAuthMode && currentUser?.role ? currentUser.role : adminProfile;
  const role = currentUser?.role || adminProfile || 'management';
  const canOperateAdmin = hasPermission(portalRole, 'operations.read.own');
  const canReadFinanceOnly = !canOperateAdmin && hasPermission(portalRole, 'payments.read.own');

  const canViewPayments = hasPermission(role, 'payments.read.own');
  const canExportReports = hasPermission(role, 'reports.export.own');
  const canReconcilePayments = hasPermission(role, 'payments.reconcile.own');

  const [tab, setTab] = React.useState(initialTab);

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
          <AlertDescription>This account does not have access to the Admin/Client cooperative portal.</AlertDescription>
        </Alert>
      </div>
    );
  }

  function exportSummary() {
    const columns = ['record_type', 'id', 'status', 'passenger_or_driver', 'pickup', 'dropoff', 'meter_fare_php', 'authorized_discount_php', 'amount_php', 'payment', 'battery_percent', 'range_km'];
    const rows = [
      columns,
      ...bookings.map(item => ['booking', item.id, item.status, item.passenger, item.pickup, item.dropoff, item.meterFare ?? item.fare, item.discount || 0, item.fare, item.payment, '', '']),
      ...fleet.map(item => ['vehicle', item.id, item.status, item.driver, item.location, '', '', '', '', '', item.battery, item.rangeKm]),
      ...(canViewPayments ? ledger.map(item => ['payment', item.id, item.status, item.driver, item.trip, '', item.meterFare ?? item.amount, item.discount || 0, item.amount, item.method, '', '']) : []),
    ];
    const csv = rows.map(row => row.map(csvEscape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `buktramco-operations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast('Operations summary downloaded as CSV.');
  }

  return (
    <AdminLayout
      role={role}
      adminProfile={adminProfile}
      activeBookingsCount={stats.activeBookings}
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
          canViewPayments={canViewPayments}
          canReconcilePayments={canReconcilePayments}
          onNavigate={setTab}
          onReconcile={reconcileTransaction}
        />
      )}
      {tab === 'map' && <CorridorFleetMap fleet={fleet} chargingStations={chargingStations} tall />}
      {tab === 'bookings' && <BookingsPage />}
      {tab === 'vehicles' && <VehiclesPage />}
      {tab === 'drivers' && <DriversPage />}
      {tab === 'charging' && <EvChargingPage />}
      {tab === 'areas' && <ServiceAreasPage />}
      {tab === 'passengers' && <PassengersPage />}
      {(tab === 'payments' || tab === 'remittance') && (
        <FinancePage
          key={tab === 'remittance' ? 'remittances' : 'ledger'}
          initialTab={tab === 'remittance' ? 'remittances' : 'ledger'}
          embedded
        />
      )}
      {tab === 'governance' && <GovernancePage />}
    </AdminLayout>
  );
}
