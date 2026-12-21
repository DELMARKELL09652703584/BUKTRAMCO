import {
  Activity, BatteryCharging, Building2, CalendarClock, CarFront,
  FileBarChart2, LayoutDashboard, LifeBuoy, MapPin, MapPinned, Megaphone,
  Radio, Receipt, Settings, Shield, UserRound, Users, Wallet,
} from 'lucide-react';

export const ADMIN_TAB_SUBTITLES = {
  overview: 'Live snapshot of EV fleet readiness, passenger rides, pending reviews, and daily targets.',
  map: 'Track live Bukidnon EV positions, route coverage, and charging bay availability.',
  analytics: 'Analyze 7-day booking volume, top-earning drivers, and cooperative performance SLAs.',
  bookings: 'Monitor all app, hotline, and street-hail bookings with route timelines and status actions.',
  vehicles: 'Register electric taxi units, assign drivers, track mileage, and monitor permit expiry.',
  drivers: 'Add cooperative drivers, issue or reset Driver App logins, and manage shift availability.',
  passengers: 'Browse registered riders and ride summaries with RA 10173 privacy-masked contacts.',
  charging: 'Manage EV charging sessions, charging station bays, and vehicle repair holds.',
  areas: 'Set Valencia & Malaybalay base flagdowns, per-km tariffs, and cooperative discounts.',
  payments: 'Verify Cash & QR Ph trip receipts, authorize refunds, and record charging utility bills.',
  remittance: 'Review and confirm daily cash shift turn-ins submitted by cooperative drivers.',
  support: 'Manage passenger & driver complaints, lost & found reports, fare disputes, and incidents.',
  users: 'Create authorized staff & driver logins and reset passwords according to role permissions.',
  dispatchers: 'View and manage Dispatch Desk operators authorized to assign rides and handle queues.',
  organizations: 'Oversee cooperative workspaces operating on the BUKTRAMCO Mobility OS.',
  roles: 'Manage staff roles, assigned members, and granular permissions in one place.',
  governance: 'Broadcast notices to drivers/riders and configure LTFRB Region X & privacy rules.',
  audit: 'Search timestamped security and operational records across logins, dispatch, and finance.',
  settings: 'Download/restore database backups, set payment gateway webhooks, and manage licensing.',
};

export interface AdminNavItem {
  id: string;
  label: string;
  icon: any;
  permission: string | string[];
  badgeKey?: string;
  badgeTone?: string;
  requireAlso?: string;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_TEMPLATE: AdminNavGroup[] = [
  {
    label: 'Command & Insights',
    items: [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.executive.read' },
      { id: 'map', label: 'Live Fleet Map', icon: MapPinned, permission: 'fleet.read.own' },
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2, permission: 'reports.read.own' },
    ],
  },
  {
    label: 'Fleet & Operations',
    items: [
      { id: 'bookings', label: 'Bookings & Trips', icon: CalendarClock, permission: 'bookings.read.own', badgeKey: 'bookings' },
      { id: 'vehicles', label: 'Vehicles & Fleet', icon: CarFront, permission: 'fleet.read.own' },
      { id: 'drivers', label: 'Drivers & Logins', icon: Users, permission: 'drivers.read.own' },
      { id: 'passengers', label: 'Passengers', icon: UserRound, permission: ['users.passenger.assist', 'dispatch.read.own'] },
      { id: 'charging', label: 'Charging & Repairs', icon: BatteryCharging, permission: 'ev.read.own' },
      { id: 'areas', label: 'Fares & Areas', icon: MapPin, permission: 'service_areas.manage.own' },
    ],
  },
  {
    label: 'Finance & Support',
    items: [
      { id: 'payments', label: 'Payments & Ledger', icon: Wallet, permission: 'payments.read.own' },
      { id: 'remittance', label: 'Driver Remittances', icon: Receipt, permission: 'remittances.read.own', badgeKey: 'remittances', badgeTone: 'amber' },
      { id: 'support', label: 'Customer Support', icon: LifeBuoy, permission: 'support.read.own', badgeKey: 'support', badgeTone: 'amber' },
    ],
  },
  {
    label: 'Team & Administration',
    items: [
      { id: 'users', label: 'Staff & Accounts', icon: Users, permission: ['platform.users.manage', 'users.passenger.assist', 'drivers.manage.own'] },
      { id: 'dispatchers', label: 'Dispatch Team', icon: Radio, permission: 'dispatch.read.own', requireAlso: 'platform.users.manage' },
      { id: 'organizations', label: 'Organizations', icon: Building2, permission: 'organizations.read.all' },
      { id: 'roles', label: 'Role Management', icon: Shield, permission: 'system.config.manage' },
      { id: 'governance', label: 'Notices & Compliance', icon: Megaphone, permission: 'governance.manage.own' },
      { id: 'audit', label: 'Audit Trail', icon: Activity, permission: 'platform.audit.read' },
      { id: 'settings', label: 'System & Backups', icon: Settings, permission: 'system.config.manage' },
    ],
  },
];

export function isAdminNavItemAllowed(role, item, hasPerm, adminProfile) {
  if (item.requireAlso && !hasPerm(role, item.requireAlso, adminProfile)) return false;
  if (Array.isArray(item.permission)) {
    return item.permission.some(p => hasPerm(role, p, adminProfile));
  }
  return hasPerm(role, item.permission, adminProfile);
}

export function getVisibleAdminTabIds(role, hasPerm, adminProfile) {
  return ADMIN_NAV_TEMPLATE.flatMap(group =>
    group.items
      .filter(item => isAdminNavItemAllowed(role, item, hasPerm, adminProfile))
      .map(item => item.id),
  );
}
