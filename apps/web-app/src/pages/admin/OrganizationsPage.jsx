import React from 'react';
import { Building2, Plus } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput } from '@/components/admin/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

function OrganizationStatusBadge({ status }) {
  const variant = status === 'Pilot active' || status === 'Active' ? 'success' : status === 'Setup sample' ? 'warning' : 'outline';
  return <Badge variant={variant} className="text-[10.5px] font-bold">{status}</Badge>;
}

/**
 * Multi-tenant Organization Directory page with search filter, clean empty state, and new tenant trigger.
 */
export default function OrganizationsPage({
  query,
  setQuery,
  visibleOrganizations,
  onOpenNewOrg,
}) {
  const { currentUser, adminProfile } = useApp();
  const canManageOrgs = hasPermission(getEffectiveRole(currentUser, adminProfile), 'organizations.manage.all');

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#f1f5f9] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Building2 size={17} className="text-[#2563eb]" /> Organization Directory ({visibleOrganizations.length})
          </CardTitle>
          <CardDescription>Manage cooperative workspaces operating on BUKTRAMCO Mobility OS</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search organizations..." />
          {canManageOrgs && (
            <Button size="sm" onClick={onOpenNewOrg} className="h-9.5 rounded-xl font-bold">
              <Plus size={14} /> Add Organization
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {visibleOrganizations.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>EV Units</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Access Scope</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleOrganizations.map(org => (
                <TableRow key={org.id}>
                  <TableCell>
                    <div className="font-bold text-[#0b1f3a]">{org.name}</div>
                    <div className="text-[11px] font-medium text-[#64748b]">{org.id}</div>
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#0b1f3a]">{org.region}</TableCell>
                  <TableCell className="text-xs font-extrabold tabular-nums text-[#2563eb]">{org.units}</TableCell>
                  <TableCell className="text-xs font-semibold tabular-nums">{org.members}</TableCell>
                  <TableCell><OrganizationStatusBadge status={org.status} /></TableCell>
                  <TableCell className="text-xs text-[#64748b]">{org.scope}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={Building2}
            title="No organizations match"
            description="Clear your search to view all registered cooperative workspaces."
            actionLabel="Clear search"
            onAction={() => setQuery('')}
          />
        )}
      </CardContent>
    </Card>
  );
}
