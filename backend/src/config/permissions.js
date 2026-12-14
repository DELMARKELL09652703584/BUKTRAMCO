export const ROLE_PERMISSIONS = Object.freeze({
  super_admin: [
    'platform.overview.read',
    'organizations.read.all',
    'organizations.manage.all',
    'platform.users.manage',
    'platform.audit.read',
    'organization.read.own',
    'operations.read.own',
    'dispatch.manage.own',
    'fleet.manage.own',
    'fleet.read.own',
    'drivers.read.own',
    'drivers.manage.own',
    'payments.read.own',
    'payments.reconcile.own',
    'remittances.read.own',
    'remittances.verify.own',
    'charging.manage.own',
    'governance.manage.own',
    'reports.export.own',
  ],
  management: [
    'organization.read.own',
    'operations.read.own',
    'fleet.manage.own',
    'fleet.read.own',
    'drivers.read.own',
    'drivers.manage.own',
    'payments.read.own',
    'remittances.read.own',
    'charging.manage.own',
    'governance.manage.own',
    'platform.audit.read',
    'reports.export.own',
  ],
  dispatch: [
    'organization.read.own',
    'operations.read.own',
    'dispatch.manage.own',
    'fleet.read.own',
    'drivers.read.own',
    'charging.manage.own',
    'rides.create.assisted',
  ],
  finance: [
    'organization.read.own',
    'operations.read.own',
    'payments.read.own',
    'payments.reconcile.own',
    'remittances.read.own',
    'remittances.verify.own',
    'governance.manage.own',
    'reports.export.own',
  ],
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
  ],
  passenger: [
    'organization.read.own',
    'rides.create.own',
    'rides.read.own',
    'payments.read.own',
    'feedback.create.own',
    'profile.manage.own',
  ],
});

export function roleHasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function setRolePermissions(role, permissions) {
  if (!ROLE_PERMISSIONS[role] || !Array.isArray(permissions)) return null;
  // Return updated copy for runtime configurable overrides if needed
  return { role, permissions: [...new Set(permissions)] };
}
