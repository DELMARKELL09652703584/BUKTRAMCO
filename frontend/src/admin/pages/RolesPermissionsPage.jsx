import React from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { ACCOUNT_CREATION_MATRIX, ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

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
  passenger: 'Self-registration via Passenger App / Web',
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
  'drivers.manage.own': 'Create driver logins & toggle availability',
  'ev.read.own': 'View EV charging stations & battery levels',
  'ev.manage.own': 'Manage EV maintenance & repair holds',
  'charging.manage.own': 'Start & finish EV charging sessions',
  'payments.read.own': 'View trip payment ledger (read-only/full)',
  'payments.reconcile.own': 'Verify QR Ph receipts & issue refunds',
  'remittances.read.own': 'View driver shift cash remittances',
  'remittances.verify.own': 'Approve or flag driver cash turn-ins',
  'audit.finance.read': 'Inspect financial audit trail',
  'support.read.own': 'Read customer support & SOS tickets',
  'support.manage.own': 'Create, escalate & resolve support tickets',
  'service_areas.manage.own': 'Edit fare rates & discount policies',
  'users.passenger.assist': 'Assist registered passenger accounts',
  'rides.read.own': 'Track own passenger rides',
  'rides.create.own': 'Book EV rides as passenger',
  'trips.read.assigned': 'View assigned driver rides',
  'trips.manage.assigned': 'Accept, start & complete assigned rides',
};

function readablePermission(perm) {
  return PERMISSION_LABELS[perm] || perm.replace(/\./g, ' › ').replace(/_/g, ' ');
}

/**
 * RBAC 10-Role & Permission reference guide with plain-English permission descriptions.
 */
export default function RolesPermissionsPage() {
  const roleKeys = Object.keys(ROLE_META);

  return (
    <div className="space-y-5">
      <Alert className="rounded-2xl border-[#d6e7df] bg-[#f4faf7]">
        <ShieldCheck className="h-4 w-4 text-[#184a3a]" />
        <AlertDescription className="text-xs font-medium text-[#224b40]">
          This reference shows all <strong>10 BUKTRAMCO Roles</strong>, who can create each account, and what actions each role is allowed to perform.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roleKeys.map(roleKey => {
          const meta = ROLE_META[roleKey];
          const perms = ROLE_PERMISSIONS[roleKey] || [];
          const creates = ACCOUNT_CREATION_MATRIX[roleKey] || [];
          return (
            <Card key={roleKey} className="admin-surface-card flex flex-col">
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="rounded-lg bg-[#f4f9f6] font-mono text-[10.5px] font-extrabold text-[#184a3a]">{meta.code}</Badge>
                    <CardTitle>{meta.label}</CardTitle>
                  </div>
                  <CardDescription className="mt-1">{meta.classification} · {meta.platform}</CardDescription>
                  <div className="mt-1 text-[11px] font-semibold text-[#55746c]">{CREATOR_NOTES[roleKey]}</div>
                </div>
                <Badge variant="secondary" className="shrink-0 text-[10.5px] font-extrabold tabular-nums">
                  {perms.length} permissions
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {creates.length > 0 && (
                  <div className="rounded-xl border border-emerald-200/80 bg-[#eff8f3] px-3 py-2 text-xs font-bold text-[#144736]">
                    Can create: {creates.map(r => ROLE_META[r]?.label || r).join(', ')}
                  </div>
                )}
                <ul className="space-y-1.5">
                  {perms.map(p => (
                    <li key={p} className="flex items-start gap-2 rounded-lg bg-[#f7faf9] px-3 py-2 text-xs font-medium text-[#264b42]">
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
