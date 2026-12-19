import {
  ACCOUNT_CREATION_MATRIX,
  ROLE_META,
  ROLE_PERMISSIONS,
  canCreateRole,
  getCreatableRoles,
  roleHasPermission,
} from '../../../api/src/operations/config/permissions.js';

export {
  ACCOUNT_CREATION_MATRIX,
  ROLE_META,
  ROLE_PERMISSIONS,
  canCreateRole,
  getCreatableRoles,
};

export const PORTAL_PERMISSIONS = Object.freeze({
  'admin-client': ROLE_PERMISSIONS.cooperative_admin,
  dispatch: ROLE_PERMISSIONS.dispatch,
  user: ROLE_PERMISSIONS.passenger,
  driver: ROLE_PERMISSIONS.driver,
});

export function roleForWorkspace(workspace, adminProfile = 'super_admin') {
  if (workspace === 'dispatch') return 'dispatch';
  if (workspace === 'user') return 'passenger';
  if (workspace === 'driver') return 'driver';
  if (workspace === 'admin-client') return adminProfile;
  return 'super_admin';
}

export function workspaceForRole(role) {
  if (role === 'dispatch') return 'dispatch';
  if (role === 'driver') return 'driver';
  if (role === 'passenger') return 'user';
  return 'admin-client';
}

export function hasPermission(roleOrPortal, permission) {
  if (!permission) return true;
  if (roleHasPermission(roleOrPortal, permission)) return true;
  return Boolean(PORTAL_PERMISSIONS[roleOrPortal]?.includes(permission));
}

export function formatRoleLabel(role) {
  return ROLE_META[role]?.label || String(role || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function getEffectiveRole(currentUser, adminProfile) {
  if (['cooperative_admin', 'super_admin'].includes(currentUser?.role) && adminProfile) {
    return adminProfile;
  }
  return currentUser?.role || adminProfile || 'super_admin';
}
