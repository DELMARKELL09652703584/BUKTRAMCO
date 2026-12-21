export const EXCLUDED_RBAC_ROLES = new Set([
  'super_admin',
  'cooperative_admin',
  'driver',
  'passenger',
]);

/**
 * Granular Permission Groups — every View, Create, Edit, and Action is strictly separated.
 * Matches the grouped 2-column checkbox modal with module-level Select All.
 */
export const PERMISSION_MODULES = [
  {
    key: 'dashboard',
    label: 'DASHBOARD & REPORTS',
    permissions: [
      { id: 'platform.overview.read', label: 'Access Web Portal' },
      { id: 'dashboard.executive.read', label: 'View Dashboard' },
      { id: 'reports.read.own', label: 'View Analytics' },
      { id: 'reports.export.own', label: 'Export Reports' },
    ],
  },
  {
    key: 'bookings',
    label: 'BOOKINGS & TRIPS',
    permissions: [
      { id: 'bookings.read.own', label: 'View Bookings' },
      { id: 'rides.create.assisted', label: 'Create Bookings' },
      { id: 'bookings.edit.own', label: 'Edit Bookings' },
      { id: 'dispatch.read.own', label: 'View Dispatch Queue' },
      { id: 'dispatch.manage.own', label: 'Assign & Dispatch EV' },
    ],
  },
  {
    key: 'vehicles',
    label: 'VEHICLES & FLEET',
    permissions: [
      { id: 'fleet.read.own', label: 'View Vehicles' },
      { id: 'fleet.create.own', label: 'Create Vehicles' },
      { id: 'fleet.edit.own', label: 'Edit Vehicles' },
      { id: 'fleet.manage.own', label: 'Manage Fleet Compliance' },
    ],
  },
  {
    key: 'drivers',
    label: 'DRIVERS & SHIFTS',
    permissions: [
      { id: 'drivers.read.own', label: 'View Drivers' },
      { id: 'drivers.create.own', label: 'Create Drivers' },
      { id: 'drivers.edit.own', label: 'Edit Drivers' },
      { id: 'drivers.manage.own', label: 'Manage Driver Shifts' },
    ],
  },
  {
    key: 'ev_charging',
    label: 'EV CHARGING & REPAIRS',
    permissions: [
      { id: 'ev.read.own', label: 'View EV Charging' },
      { id: 'charging.create.own', label: 'Create Charging Session' },
      { id: 'ev.manage.own', label: 'Edit Maintenance Holds' },
      { id: 'charging.manage.own', label: 'Manage Charging Actions' },
    ],
  },
  {
    key: 'payments',
    label: 'PAYMENTS & LEDGER',
    permissions: [
      { id: 'payments.read.own', label: 'View Payments' },
      { id: 'payments.reconcile.own', label: 'Reconcile & Refund Payments' },
    ],
  },
  {
    key: 'remittances',
    label: 'DRIVER REMITTANCES',
    permissions: [
      { id: 'remittances.read.own', label: 'View Remittances' },
      { id: 'remittances.verify.own', label: 'Verify Remittances' },
    ],
  },
  {
    key: 'support',
    label: 'CUSTOMER SUPPORT & SOS',
    permissions: [
      { id: 'support.read.own', label: 'View Support Tickets' },
      { id: 'support.create.own', label: 'Create Support Tickets' },
      { id: 'support.manage.own', label: 'Edit & Resolve Tickets' },
      { id: 'users.passenger.assist', label: 'Assist Passenger Accounts' },
    ],
  },
  {
    key: 'fares',
    label: 'FARES & SERVICE AREAS',
    permissions: [
      { id: 'operations.read.own', label: 'View Service Areas' },
      { id: 'service_areas.manage.own', label: 'Edit Fares & Discounts' },
    ],
  },
  {
    key: 'governance',
    label: 'STAFF & GOVERNANCE',
    permissions: [
      { id: 'platform.users.create', label: 'Create Staff Accounts' },
      { id: 'platform.users.manage', label: 'Edit Staff Accounts' },
      { id: 'governance.manage.own', label: 'Manage Notices & Rules' },
      { id: 'system.config.manage', label: 'Manage System Settings' },
    ],
  },
  {
    key: 'audit',
    label: 'AUDIT TRAIL (APPEND-ONLY)',
    permissions: [
      { id: 'platform.audit.read', label: 'View Audit Trail' },
      { id: 'audit.finance.read', label: 'View Financial Audit' },
    ],
  },
];

export const PERMISSION_LABEL_MAP = Object.fromEntries(
  PERMISSION_MODULES.flatMap(m => m.permissions.map(p => [p.id, p.label])),
);

export function readablePermission(permId) {
  return PERMISSION_LABEL_MAP[permId] || permId.replace(/\./g, ' › ').replace(/_/g, ' ');
}

export const ALL_MANAGED_PERMISSION_KEYS = PERMISSION_MODULES.flatMap(m =>
  m.permissions.map(p => p.id),
);
