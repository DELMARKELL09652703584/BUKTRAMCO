import {
  Activity, BatteryCharging, Building2, CalendarClock, CarFront,
  FileBarChart2, LayoutDashboard, LifeBuoy, MapPin, MapPinned, Radio, Receipt, Settings, ShieldCheck,
  UserRound, Users, Wallet,
} from 'lucide-react';

export const ADMIN_TAB_SUBTITLES = {
  overview: 'Monitor live fleet readiness, bookings, pending settlements, and executive operational KPIs.',
  map: 'Inspect live EV positions, zone statuses, and cooperative charging station availability.',
  analytics: 'Compare booking channels, driver earnings leaderboard, and operational benchmarks.',
  bookings: 'Track active and past rides, inspect status timelines, auto-match EVs, or cancel stuck bookings.',
  vehicles: 'Register electric taxi units, verify LTFRB Region X permits, and assign drivers.',
  drivers: 'Provision cooperative drivers, assign vehicles, and create or reset their Driver App credentials.',
  passengers: 'Browse registered riders and ride summaries with RA 10173 privacy-masked contacts.',
  charging: 'Manage active charging sessions, charging bay availability, and vehicle downtime logs.',
  areas: 'Configure Valencia & Malaybalay base flagdowns, per-km fares, and cooperative discount rules.',
  payments: 'Verify Cash & QR Ph trip receipts and maintain an accurate financial ledger.',
  remittance: 'Review and approve shift cash turn-ins submitted by cooperative drivers.',
  support: 'Handle complaints, lost & found reports, fare disputes, and ride incident tickets.',
  users: 'Manage RBAC accounts under BUKTRAMCO hierarchy and reset account credentials.',
  dispatchers: 'Manage Dispatch Desk operators authorized to coordinate queues and assign rides.',
  organizations: 'Oversee cooperative tenant workspaces operating under the BUKTRAMCO Mobility OS.',
  access: 'Inspect the 10-role BUKTRAMCO access control matrix and account creation hierarchy.',
  governance: 'Verify LTFRB compliance switches, RA 10173 DPO contacts, and operational continuity controls.',
  audit: 'Review timestamped audit records for authentication, dispatch actions, trips, finance, and system changes.',
  settings: 'Export SHA-256 verified database backups, restore snapshots, and inspect infrastructure status.',
};

export const ADMIN_NAV_TEMPLATE = [
  {
    label: 'START & INSIGHTS',
    items: [
      { id: 'overview', label: 'Executive Dashboard', icon: LayoutDashboard, permission: 'dashboard.executive.read' },
      { id: 'map', label: 'Live Fleet Map', icon: MapPinned, permission: 'fleet.read.own' },
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2, permission: 'reports.read.own' },
    ],
  },
  {
    label: 'FLEET & OPERATIONS',
    items: [
      { id: 'bookings', label: 'Bookings & Trips', icon: CalendarClock, permission: 'bookings.read.own', badgeKey: 'bookings' },
      { id: 'vehicles', label: 'Vehicles & Fleet', icon: CarFront, permission: 'fleet.read.own' },
      { id: 'drivers', label: 'Drivers & Logins', icon: Users, permission: 'drivers.read.own' },
      { id: 'passengers', label: 'Passengers', icon: UserRound, permission: ['users.passenger.assist', 'dispatch.read.own'] },
      { id: 'charging', label: 'EV & Charging', icon: BatteryCharging, permission: 'ev.read.own' },
      { id: 'areas', label: 'Fares & Areas', icon: MapPin, permission: 'service_areas.manage.own' },
    ],
  },
  {
    label: 'FINANCE & SUPPORT',
    items: [
      { id: 'payments', label: 'Payments & Ledger', icon: Wallet, permission: 'payments.read.own' },
      { id: 'remittance', label: 'Driver Remittances', icon: Receipt, permission: 'remittances.read.own', badgeKey: 'remittances', badgeTone: 'amber' },
      { id: 'support', label: 'Customer Support', icon: LifeBuoy, permission: 'support.read.own', badgeKey: 'support', badgeTone: 'amber' },
    ],
  },
  {
    label: 'USERS & SYSTEM ADMIN',
    items: [
      { id: 'users', label: 'User Accounts', icon: Users, permission: ['platform.users.manage', 'users.passenger.assist', 'drivers.manage.own'] },
      { id: 'dispatchers', label: 'Dispatchers', icon: Radio, permission: 'dispatch.read.own', requireAlso: 'platform.users.manage' },
      { id: 'organizations', label: 'Organizations', icon: Building2, permission: 'organizations.read.all' },
      { id: 'access', label: 'Roles & Matrix', icon: ShieldCheck, permission: 'system.config.manage' },
      { id: 'governance', label: 'Compliance & Rules', icon: ShieldCheck, permission: 'governance.manage.own' },
      { id: 'audit', label: 'Audit Logs', icon: Activity, permission: 'platform.audit.read' },
      { id: 'settings', label: 'Backup & System', icon: Settings, permission: 'system.config.manage' },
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
