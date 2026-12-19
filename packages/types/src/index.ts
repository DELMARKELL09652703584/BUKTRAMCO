export type AppRole =
  | 'super_admin'
  | 'system_admin'
  | 'cooperative_admin'
  | 'operations_manager'
  | 'management'
  | 'dispatch'
  | 'finance'
  | 'fleet_maintenance'
  | 'customer_support'
  | 'executive_viewer'
  | 'driver'
  | 'passenger';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'driver_assigned'
  | 'en_route'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'declined';

export interface AuthUser {
  id: string;
  jti?: string | null;
  email: string;
  fullName: string;
  role: AppRole;
  organizationId: string;
  driverId: string | null;
}

export interface RangeGuardPolicy {
  minDispatchBatteryPct: number;
  safetyReserveKm: number;
  lowBatteryThresholdPct: number;
}

export interface RangeGuardResult {
  allowed: boolean;
  requiredRangeKm: number;
  availableRangeKm: number;
  batteryPct: number;
  reason: string;
}

export const ROLE_PERMISSIONS: Record<AppRole, readonly string[]> = {
  super_admin: ['*'],
  system_admin: [
    'system.config.manage',
    'users.manage',
    'fleet.read.own',
    'fleet.manage.own',
    'bookings.read.own',
    'dispatch.assign.own',
    'payments.read.own',
    'audit.read.own',
  ],
  cooperative_admin: [
    'users.manage',
    'fleet.read.own',
    'fleet.manage.own',
    'bookings.read.own',
    'dispatch.assign.own',
    'payments.read.own',
    'payments.reconcile.own',
    'audit.read.own',
  ],
  operations_manager: [
    'fleet.read.own',
    'fleet.manage.own',
    'bookings.read.own',
    'dispatch.assign.own',
    'payments.read.own',
  ],
  management: [
    'fleet.read.own',
    'bookings.read.own',
    'dispatch.assign.own',
    'payments.read.own',
  ],
  dispatch: [
    'fleet.read.own',
    'bookings.read.own',
    'dispatch.assign.own',
  ],
  finance: [
    'bookings.read.own',
    'payments.read.own',
    'payments.reconcile.own',
  ],
  fleet_maintenance: [
    'fleet.read.own',
    'fleet.manage.own',
  ],
  customer_support: [
    'bookings.read.own',
    'support.manage.own',
  ],
  executive_viewer: [
    'fleet.read.own',
    'bookings.read.own',
    'payments.read.own',
  ],
  driver: [
    'bookings.read.own',
    'driver.telemetry.write',
    'driver.trip.update',
    'payments.read.own',
  ],
  passenger: [
    'bookings.create.own',
    'bookings.read.own',
    'payments.read.own',
  ],
};

export function roleHasPermission(role: AppRole, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
}
