import React from 'react';
import { Check } from 'lucide-react';
import { ACCOUNT_CREATION_MATRIX, ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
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
  driver: 'Provisioned by Cooperative Admin / Operations Manager',
  passenger: 'Self-registration with consent',
};

/**
 * RBAC 10-Role & Permission matrix reflecting BUKTRAMCO System Users & Access Control specification.
 */
export default function RolesPermissionsPage() {
  const roleKeys = Object.keys(ROLE_META);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {roleKeys.map(roleKey => {
          const meta = ROLE_META[roleKey];
          const perms = ROLE_PERMISSIONS[roleKey] || [];
          const creates = ACCOUNT_CREATION_MATRIX[roleKey] || [];
          return (
            <Card key={roleKey} className="admin-surface-card flex flex-col">
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-3.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="font-mono text-[10px] font-extrabold text-[#184a3a]">{meta.code}</Badge>
                    <CardTitle>{meta.label}</CardTitle>
                  </div>
                  <CardDescription className="mt-1">{meta.classification} · {meta.platform}</CardDescription>
                  <div className="mt-1 text-[10.5px] font-semibold text-[#5b7c73]">{CREATOR_NOTES[roleKey]}</div>
                </div>
                <Badge variant="secondary" className="shrink-0 text-[10px] font-extrabold tabular-nums">
                  {perms.length} rules
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-3.5">
                {creates.length > 0 && (
                  <div className="rounded-lg border border-emerald-200/70 bg-[#eff8f3] px-2.5 py-1.5 text-[10.5px] font-bold text-[#144736]">
                    Creates: {creates.map(r => ROLE_META[r]?.label || r).join(', ')}
                  </div>
                )}
                <ul className="space-y-1.5">
                  {perms.map(p => (
                    <li key={p} className="flex items-center gap-2 rounded-lg bg-[#f6faf8] px-3 py-1.5 text-[11px] font-semibold text-[#3f645b]">
                      <Check size={12} className="shrink-0 text-emerald-600" />
                      <span className="truncate font-mono text-[10.5px]">{p}</span>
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
