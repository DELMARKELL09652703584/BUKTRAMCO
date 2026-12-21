export const ROLE_META = Object.freeze({
  super_admin: { code: 'SA', label: 'Super Admin', classification: 'Technical administration', platform: 'Web' },
  cooperative_admin: { code: 'CA', label: 'Cooperative Admin', classification: 'Cooperative administration', platform: 'Web' },
  executive_management: { code: 'EX', label: 'Executive Management / Board', classification: 'Management (Read-only)', platform: 'Web' },
  operations_manager: { code: 'OM', label: 'Operations Manager', classification: 'Operational management', platform: 'Web' },
  finance: { code: 'FO', label: 'Finance Officer / Cashier', classification: 'Financial management', platform: 'Web' },
  dispatch: { code: 'DP', label: 'Dispatcher', classification: 'Operational personnel', platform: 'Web' },
  fleet_officer: { code: 'FM', label: 'Fleet Management Officer', classification: 'Operational personnel', platform: 'Web' },
  customer_support: { code: 'CS', label: 'Customer Support Officer', classification: 'Support personnel', platform: 'Web' },
  driver: { code: 'DR', label: 'Driver', classification: 'Transportation provider', platform: 'Mobile app' },
  passenger: { code: 'PX', label: 'Client / Passenger', classification: 'Customer', platform: 'Mobile app / web' },
});

export const ACCOUNT_CREATION_MATRIX = Object.freeze({
  super_admin: ['cooperative_admin'],
  cooperative_admin: [
    'executive_management',
    'operations_manager',
    'finance',
    'dispatch',
    'fleet_officer',
    'customer_support',
    'driver',
  ],
  operations_manager: ['driver'],
  management: ['driver'],
});

const OPERATIONS_MANAGER_PERMS = [
  'organization.read.own',
  'platform.overview.read',
  'dashboard.executive.read',
  'operations.read.own',
  'fleet.read.own',
  'fleet.manage.own',
  'bookings.read.own',
  'dispatch.read.own',
  'dispatch.manage.own',
  'rides.create.assisted',
  'drivers.read.own',
  'drivers.manage.own',
  'ev.read.own',
  'ev.manage.own',
  'charging.manage.own',
  'support.read.own',
  'support.manage.own',
  'reports.read.own',
  'reports.export.own',
  'service_areas.manage.own',
  'governance.manage.own',
];

export const ROLE_PERMISSIONS = Object.freeze({
  // 01 | Super Admin: technical platform administration (strictly excluded from financial transactions)
  super_admin: [
    'system.monitor.read',
    'platform.overview.read',
    'dashboard.executive.read',
    'platform.users.manage',
    'organizations.read.all',
    'organizations.manage.all',
    'reports.read.own',
    'system.config.manage',
    'governance.manage.own',
    'platform.audit.read',
  ],
  // 02 | Cooperative Admin: full cooperative authority across operations, fleet, dispatch, finance, support, and governance (excluded from Super Admin platform/server tools)
  cooperative_admin: [
    'organization.read.own',
    'platform.users.manage',
    'platform.overview.read',
    'dashboard.executive.read',
    'operations.read.own',
    'fleet.read.own',
    'fleet.manage.own',
    'bookings.read.own',
    'dispatch.read.own',
    'dispatch.manage.own',
    'rides.create.assisted',
    'drivers.read.own',
    'drivers.manage.own',
    'ev.read.own',
    'ev.manage.own',
    'charging.manage.own',
    'payments.read.own',
    'payments.reconcile.own',
    'remittances.read.own',
    'remittances.verify.own',
    'audit.finance.read',
    'support.read.own',
    'support.manage.own',
    'users.passenger.assist',
    'reports.read.own',
    'reports.export.own',
    'system.config.manage',
    'service_areas.manage.own',
    'governance.manage.own',
    'platform.audit.read',
    'organizations.read.all',
  ],
  // 03 | Executive Management / Board: strictly read-only oversight across operations, fleet, and finances
  executive_management: [
    'organization.read.own',
    'platform.overview.read',
    'dashboard.executive.read',
    'operations.read.own',
    'fleet.read.own',
    'bookings.read.own',
    'drivers.read.own',
    'ev.read.own',
    'payments.read.own',
    'remittances.read.own',
    'reports.read.own',
  ],
  // 04 | Operations Manager: day-to-day fleet, driver provisioning, dispatch, bookings, EV, and support
  operations_manager: OPERATIONS_MANAGER_PERMS,
  // Legacy alias preserved for backward compatibility
  management: OPERATIONS_MANAGER_PERMS,
  // 05 | Finance Officer / Cashier: full authority over payment reconciliation & driver remittances
  finance: [
    'organization.read.own',
    'platform.overview.read',
    'dashboard.executive.read',
    'operations.read.own',
    'bookings.read.own',
    'payments.read.own',
    'payments.reconcile.own',
    'remittances.read.own',
    'remittances.verify.own',
    'reports.read.own',
    'reports.export.own',
    'platform.audit.read',
    'audit.finance.read',
  ],
  // 06 | Dispatcher: booking queue, EV Range Guard matching, cancellations, and trip coordination
  dispatch: [
    'organization.read.own',
    'operations.read.own',
    'fleet.read.own',
    'bookings.read.own',
    'dispatch.read.own',
    'dispatch.manage.own',
    'drivers.read.own',
    'ev.read.own',
    'support.read.own',
    'support.manage.own',
    'reports.read.own',
    'rides.create.assisted',
  ],
  // 07 | Fleet Management Officer: EV registration, preventive maintenance, battery health, charging hubs
  fleet_officer: [
    'organization.read.own',
    'platform.overview.read',
    'operations.read.own',
    'fleet.read.own',
    'fleet.manage.own',
    'drivers.read.own',
    'bookings.read.own',
    'ev.read.own',
    'ev.manage.own',
    'charging.manage.own',
    'reports.read.own',
  ],
  // 08 | Customer Support Officer: complaints, lost & found, fare disputes, ratings review, passenger assistance
  customer_support: [
    'organization.read.own',
    'platform.overview.read',
    'operations.read.own',
    'users.passenger.assist',
    'fleet.read.own',
    'bookings.read.own',
    'payments.read.own',
    'support.read.own',
    'support.manage.own',
    'reports.read.own',
  ],
  // 09 | Driver: mobile app trip execution, telemetry, shifts, earnings, remittance & support
  driver: [
    'organization.read.own',
    'trips.read.assigned',
    'trips.update.assigned',
    'trips.street_hail.create',
    'shift.availability.update.own',
    'vehicle.status.update.assigned',
    'charging.manage.own',
    'earnings.read.own',
    'remittances.create.own',
    'remittances.read.own',
    'support.read.own',
    'support.create.own',
  ],
  // 10 | Client / Passenger: self-registered rider booking, tracking, payments, receipts & support
  passenger: [
    'organization.read.own',
    'rides.create.own',
    'rides.read.own',
    'payments.read.own',
    'feedback.create.own',
    'profile.manage.own',
    'support.read.own',
    'support.create.own',
  ],
});

export function roleHasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getCreatableRoles(actorRole) {
  return ACCOUNT_CREATION_MATRIX[actorRole] || [];
}

export function canCreateRole(actorRole, targetRole) {
  return getCreatableRoles(actorRole).includes(targetRole);
}

export function setRolePermissions(role, permissions) {
  if (!ROLE_PERMISSIONS[role] || !Array.isArray(permissions)) return null;
  return { role, permissions: [...new Set(permissions)] };
}
