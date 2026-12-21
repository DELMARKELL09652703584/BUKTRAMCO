import React from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { AdminSearchInput } from '@/admin/components/AdminPrimitives.jsx';
import { ACCOUNT_CREATION_MATRIX, ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { cn } from '@/lib/utils.js';

const CREATOR_NOTES = {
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

const PERMISSION_LABELS = {
  'system.monitor.read': 'Monitor backend & system status',
  'platform.overview.read': 'Open Web Admin Portal',
  'dashboard.executive.read': 'View Executive Dashboard KPIs',
  'platform.users.manage': 'Create & reset allowed staff accounts',
  'organizations.read.all': 'View cooperative organizations',
  'organizations.manage.all': 'Create & manage organizations',
  'reports.read.own': 'View operational analytics & reports',
  'reports.export.own': 'Download CSV reports & summaries',
  'system.config.manage': 'Configure backups, gateways & settings',
  'governance.manage.own': 'Broadcast notices & manage LTFRB/privacy rules',
  'platform.audit.read': 'Inspect full platform audit trail',
  'organization.read.own': 'Access own cooperative workspace',
  'operations.read.own': 'View daily operational feeds',
  'fleet.read.own': 'View EV fleet roster & live map',
  'fleet.manage.own': 'Register EVs, assign drivers & update repairs',
  'bookings.read.own': 'View bookings, statuses & timelines',
  'dispatch.read.own': 'View Dispatch queues & Range Guard',
  'dispatch.manage.own': 'Assign EVs, auto-match & cancel bookings',
  'rides.create.assisted': 'Book rides on behalf of callers',
  'drivers.read.own': 'View driver roster & earnings',
  'drivers.manage.own': 'Create driver logins & schedule shifts',
  'ev.read.own': 'View EV charging stations & battery levels',
  'ev.manage.own': 'Manage EV maintenance & repair holds',
  'charging.manage.own': 'Start & finish EV charging sessions',
  'payments.read.own': 'View trip payment ledger',
  'payments.reconcile.own': 'Verify QR Ph receipts & issue refunds',
  'remittances.read.own': 'View driver shift cash remittances',
  'remittances.verify.own': 'Approve or flag driver cash turn-ins',
  'audit.finance.read': 'Inspect financial audit trail',
  'support.read.own': 'Read customer support, ratings & SOS tickets',
  'support.manage.own': 'Create, escalate & resolve support tickets',
  'service_areas.manage.own': 'Edit fare rates & discount policies',
  'users.passenger.assist': 'Assist registered passenger accounts',
  'rides.read.own': 'Track own passenger rides',
  'rides.create.own': 'Book EV rides as passenger',
  'trips.read.assigned': 'View assigned driver rides',
  'trips.update.assigned': 'Accept, start & complete assigned rides',
  'trips.street_hail.create': 'Record street-hail trips',
  'shift.availability.update.own': 'Toggle own online shift status',
  'vehicle.status.update.assigned': 'Update assigned EV battery & GPS',
  'earnings.read.own': 'View own driver shift earnings',
  'remittances.create.own': 'Submit cash shift remittances to Finance',
  'feedback.create.own': 'Submit trip rating & rider feedback',
  'profile.manage.own': 'Manage own rider profile & saved places',
  'support.create.own': 'Submit support inquiries or SOS alerts',
};

const MATRIX_ROWS = [
  ['System monitoring', 'A', 'V', '—', '—', '—', '—', '—', '—', '—', '—'],
  ['User management', 'A', 'A', '—', 'L', '—', '—', '—', 'L', 'L', 'L'],
  ['Executive dashboard', 'V', 'A', 'V', 'V', 'L', '—', '—', '—', '—', '—'],
  ['Fleet monitoring', '—', 'V', 'V', 'A', '—', 'A', 'A', 'L', 'L', 'L'],
  ['Bookings and trips', '—', 'V', 'V', 'A', 'V', 'A', 'V', 'L', 'L', 'L'],
  ['Preferred / scheduled offers*', '—', 'V', 'V', 'A', '—', 'A', '—', 'L', 'L', 'L'],
  ['Booking notifications', 'T', 'V', '—', 'A', '—', 'A', '—', 'L', 'L', 'L'],
  ['Dispatch management', '—', 'V', '—', 'A', '—', 'A', '—', '—', 'L', '—'],
  ['Driver management', '—', 'A', 'V', 'A', '—', 'V', 'V', '—', 'L', '—'],
  ['Vehicle management', '—', 'A', 'V', 'A', '—', 'V', 'A', '—', 'L', '—'],
  ['EV management', '—', 'V', 'V', 'A', '—', 'V', 'A', '—', 'L', '—'],
  ['Payment transactions', '—', 'V', 'V', '—', 'A', '—', '—', 'L', 'L', 'L'],
  ['Financial remittance', '—', 'V', 'V', '—', 'A', '—', '—', '—', 'L', '—'],
  ['Customer support', '—', 'V', '—', 'A', '—', 'L', '—', 'A', 'L', 'L'],
  ['Reports and analytics', 'T', 'A', 'V', 'A', 'A', 'L', 'L', 'L', 'L', 'L'],
  ['System configuration', 'A', 'A', '—', 'L', '—', '—', '—', '—', '—', '—'],
  ['Security and audit logs', 'A', 'A', '—', '—', 'L', '—', '—', '—', '—', '—'],
];

const MATRIX_COLS = ['SA', 'CA', 'EX', 'OM', 'FO', 'DP', 'FM', 'CS', 'DR', 'CP'];

function matrixBadgeClass(code) {
  if (code === 'A') return 'bg-emerald-100 text-emerald-800';
  if (code === 'V') return 'bg-sky-50 text-sky-700';
  if (code === 'L') return 'bg-amber-50 text-amber-800';
  if (code === 'T') return 'bg-indigo-50 text-indigo-700';
  return 'text-slate-400';
}

function readablePermission(perm) {
  return PERMISSION_LABELS[perm] || perm.replace(/\./g, ' › ').replace(/_/g, ' ');
}

/**
 * RBAC 10-Role Access Control Matrix, Account Creation Hierarchy, and Searchable Role Specifications.
 */
export default function RolesPermissionsPage() {
  const [query, setQuery] = React.useState('');
  const normalized = query.trim().toLowerCase();

  const roleKeys = Object.keys(ROLE_META).filter(key => {
    if (!normalized) return true;
    const meta = ROLE_META[key];
    const perms = ROLE_PERMISSIONS[key] || [];
    return meta.label.toLowerCase().includes(normalized)
      || meta.code.toLowerCase().includes(normalized)
      || perms.some(p => readablePermission(p).toLowerCase().includes(normalized) || p.toLowerCase().includes(normalized));
  });

  return (
    <div className="space-y-5">
      <Alert className="rounded-2xl border-[#e2e8f0] bg-[#eff6ff]">
        <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
        <AlertDescription className="text-xs font-medium text-[#475569]">
          <strong>10-Role RBAC Hierarchy:</strong> Super Admin (<strong>SA</strong>) → Cooperative Admin (<strong>CA</strong>) → Staff Roles <strong>03–08 &amp; Driver</strong> (Operations Manager <strong>OM</strong> may also provision Drivers; Passengers self-register).
        </AlertDescription>
      </Alert>

      {/* Official Recommended Access Control Matrix (Page 5) */}
      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#f1f5f9] pb-4">
          <div>
            <CardTitle>BUKTRAMCO Access Control Matrix</CardTitle>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800">A = Authorized</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-sky-700">V = View Only</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-amber-800">L = Limited</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700">T = Technical</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">— = Restricted</span>
            </div>
          </div>
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search roles or permissions..." />
        </CardHeader>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Module</TableHead>
                {MATRIX_COLS.map(col => (
                  <TableHead key={col} className="text-center">{col}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {MATRIX_ROWS.map(([moduleName, ...codes]) => (
                <TableRow key={moduleName}>
                  <TableCell className="font-bold text-[#0b1f3a]">{moduleName}</TableCell>
                  {codes.map((code, idx) => (
                    <TableCell key={`${moduleName}-${MATRIX_COLS[idx]}`} className="text-center">
                      <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-extrabold', matrixBadgeClass(code))}>
                        {code}
                      </span>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detailed Role Specifications */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roleKeys.map(roleKey => {
          const meta = ROLE_META[roleKey];
          const perms = ROLE_PERMISSIONS[roleKey] || [];
          const creates = ACCOUNT_CREATION_MATRIX[roleKey] || [];
          return (
            <Card key={roleKey} className="admin-surface-card flex flex-col">
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 border-b border-[#f1f5f9] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="rounded-lg bg-[#f8fafc] font-mono text-[10.5px] font-extrabold text-[#2563eb]">{meta.code}</Badge>
                    <CardTitle>{meta.label}</CardTitle>
                  </div>
                  <CardDescription className="mt-1">{meta.classification} · {meta.platform}</CardDescription>
                  <div className="mt-1 text-[11px] font-semibold text-[#64748b]">{CREATOR_NOTES[roleKey]}</div>
                </div>
                <Badge variant="secondary" className="shrink-0 text-[10.5px] font-extrabold tabular-nums">
                  {perms.length} rules
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {creates.length > 0 && (
                  <div className="rounded-xl border border-emerald-200/80 bg-[#eff6ff] px-3 py-2 text-xs font-bold text-[#2563eb]">
                    Can create: {creates.map(r => ROLE_META[r]?.label || r).join(', ')}
                  </div>
                )}
                <ul className="space-y-1.5">
                  {perms.map(p => (
                    <li key={p} className="flex items-start gap-2 rounded-lg bg-[#f8fafc] px-3 py-2 text-xs font-medium text-[#475569]">
                      <Check size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>{readablePermission(p)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
