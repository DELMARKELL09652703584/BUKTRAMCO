export const CREATOR_NOTES = {
  super_admin: 'Initial platform deployment only',
  cooperative_admin: 'Provisioned by Super Admin',
  executive_management: 'Provisioned by Cooperative Admin',
  operations_manager: 'Provisioned by Cooperative Admin',
  finance: 'Provisioned by Cooperative Admin',
  dispatch: 'Provisioned by Cooperative Admin',
  fleet_officer: 'Provisioned by Cooperative Admin',
  customer_support: 'Provisioned by Cooperative Admin',
  driver: 'Provisioned by Cooperative Admin or Operations Manager',
  passenger: 'Self-registration with OTP verification',
};

export const PERMISSION_GROUPS = [
  {
    module: 'Dashboard & Reports',
    items: [
      { id: 'platform.overview.read', action: 'View', label: 'Access Web Portal' },
      { id: 'dashboard.executive.read', action: 'View', label: 'Executive Dashboard KPIs' },
      { id: 'reports.read.own', action: 'View', label: 'Analytics & Reports' },
      { id: 'reports.export.own', action: 'Export', label: 'Export CSV / PDF Reports' },
    ],
  },
  {
    module: 'Bookings & Dispatch',
    items: [
      { id: 'bookings.read.own', action: 'View', label: 'View Bookings & Timelines' },
      { id: 'dispatch.read.own', action: 'View', label: 'View Dispatch Queue & Range Guard' },
      { id: 'dispatch.manage.own', action: 'Manage', label: 'Assign EVs, Auto-Match & Cancel' },
      { id: 'rides.create.assisted', action: 'Create', label: 'Create Hotline / Street-Hail Bookings' },
    ],
  },
  {
    module: 'Fleet, Drivers & EV Charging',
    items: [
      { id: 'fleet.read.own', action: 'View', label: 'View EV Fleet & Live Corridor Map' },
      { id: 'fleet.manage.own', action: 'Edit', label: 'Register EVs, Repairs & Compliance' },
      { id: 'drivers.read.own', action: 'View', label: 'View Driver Roster & Shifts' },
      { id: 'drivers.manage.own', action: 'Create/Edit', label: 'Create Driver Accounts & Schedules' },
      { id: 'ev.read.own', action: 'View', label: 'View EV Battery & Charging Stations' },
      { id: 'ev.manage.own', action: 'Edit', label: 'Manage EV Maintenance Holds' },
      { id: 'charging.manage.own', action: 'Action', label: 'Start & End EV Charging Sessions' },
    ],
  },
  {
    module: 'Finance & Remittances',
    items: [
      { id: 'payments.read.own', action: 'View', label: 'View Payment Ledger' },
      { id: 'payments.reconcile.own', action: 'Verify', label: 'Reconcile QR Ph, Refunds & Utility Costs' },
      { id: 'remittances.read.own', action: 'View', label: 'View Driver Cash Remittances' },
      { id: 'remittances.verify.own', action: 'Approve', label: 'Verify / Flag Driver Cash Turn-Ins' },
      { id: 'audit.finance.read', action: 'View', label: 'Inspect Financial Audit Trail' },
    ],
  },
  {
    module: 'Support, Users & Governance',
    items: [
      { id: 'support.read.own', action: 'View', label: 'View Support & SOS Tickets' },
      { id: 'support.manage.own', action: 'Edit', label: 'Escalate & Resolve Support Tickets' },
      { id: 'users.passenger.assist', action: 'Assist', label: 'Assist Passenger Accounts' },
      { id: 'platform.users.manage', action: 'Create/Edit', label: 'Provision & Reset Staff Accounts' },
      { id: 'service_areas.manage.own', action: 'Edit', label: 'Edit Fares, Corridors & Discounts' },
      { id: 'governance.manage.own', action: 'Edit', label: 'Announcements, LTFRB & Privacy Rules' },
      { id: 'system.config.manage', action: 'Manage', label: 'Manage Roles, Backups & Settings' },
      { id: 'platform.audit.read', action: 'View', label: 'View Append-Only Audit Logs' },
    ],
  },
];

export const PERMISSION_LABELS = Object.fromEntries(
  PERMISSION_GROUPS.flatMap(g => g.items.map(i => [i.id, i.label])),
);

export function readablePermission(perm) {
  return PERMISSION_LABELS[perm] || perm.replace(/\./g, ' › ').replace(/_/g, ' ');
}

export const MATRIX_ROWS = [
  ['System monitoring', 'A', 'V', '—', '—', '—', '—', '—', '—'],
  ['User management', 'A', 'A', '—', 'L', '—', '—', '—', 'L'],
  ['Executive dashboard', 'V', 'A', 'V', 'V', 'L', '—', '—', '—'],
  ['Fleet monitoring', '—', 'V', 'V', 'A', '—', 'A', 'A', 'L'],
  ['Bookings and trips', '—', 'V', 'V', 'A', 'V', 'A', 'V', 'L'],
  ['Dispatch management', '—', 'V', '—', 'A', '—', 'A', '—', '—'],
  ['Driver management', '—', 'A', 'V', 'A', '—', 'V', 'V', '—'],
  ['Vehicle management', '—', 'A', 'V', 'A', '—', 'V', 'A', '—'],
  ['EV management', '—', 'V', 'V', 'A', '—', 'V', 'A', '—'],
  ['Payment transactions', '—', 'V', 'V', '—', 'A', '—', '—', 'L'],
  ['Financial remittance', '—', 'V', 'V', '—', 'A', '—', '—', '—'],
  ['Customer support', '—', 'V', '—', 'A', '—', 'L', '—', 'A'],
  ['Reports and analytics', 'T', 'A', 'V', 'A', 'A', 'L', 'L', 'L'],
  ['System configuration', 'A', 'A', '—', 'L', '—', '—', '—', '—'],
  ['Security and audit logs', 'A', 'A', '—', '—', 'L', '—', '—', '—'],
];

export const MATRIX_COLS = ['SA', 'CA', 'EX', 'OM', 'FO', 'DP', 'FM', 'CS'];
