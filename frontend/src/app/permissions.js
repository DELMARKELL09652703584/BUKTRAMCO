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

export const PORTAL_PERMISSIONS = Object.freeze({
  'super-admin': ROLE_PERMISSIONS.super_admin,
  'admin-client': ROLE_PERMISSIONS.management,
  dispatch: ROLE_PERMISSIONS.dispatch,
  user: ROLE_PERMISSIONS.passenger,
  driver: ROLE_PERMISSIONS.driver,
});

export const ADMIN_CLIENT_PROFILES = Object.freeze({
  management: ROLE_PERMISSIONS.management,
  dispatch: ROLE_PERMISSIONS.dispatch,
  finance: ROLE_PERMISSIONS.finance,
});

export function roleForWorkspace(workspace, adminProfile = 'management') {
  if (workspace === 'super-admin') return 'super_admin';
  if (workspace === 'dispatch') return 'dispatch';
  if (workspace === 'user') return 'passenger';
  if (workspace === 'driver') return 'driver';
  if (workspace === 'admin-client') return adminProfile;
  return 'management';
}

export function workspaceForRole(role) {
  if (role === 'super_admin') return 'super-admin';
  if (role === 'dispatch') return 'dispatch';
  if (role === 'passenger') return 'user';
  if (role === 'driver') return 'driver';
  return 'admin-client';
}

export function hasPermission(portalOrRole, permission, profile) {
  if (ROLE_PERMISSIONS[portalOrRole]) {
    return ROLE_PERMISSIONS[portalOrRole].includes(permission);
  }
  if (portalOrRole === 'admin-client' && profile && ADMIN_CLIENT_PROFILES[profile]) {
    return ADMIN_CLIENT_PROFILES[profile].includes(permission);
  }
  return PORTAL_PERMISSIONS[portalOrRole]?.includes(permission) ?? false;
}
