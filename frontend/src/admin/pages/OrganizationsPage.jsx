import React from 'react';
import { Plus, Search } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

function OrganizationStatusBadge({ status }) {
  const variant = status === 'Pilot active' || status === 'Active' ? 'success' : status === 'Setup sample' ? 'warning' : 'outline';
  return <Badge variant={variant} className="text-[10px] font-bold">{status}</Badge>;
}

/**
 * Multi-tenant Organization Directory page with search filter and new tenant trigger.
 */
export default function OrganizationsPage({
  query,
  setQuery,
  visibleOrganizations,
  onOpenNewOrg,
}) {
  const { currentUser } = useApp();
  const canManageOrgs = hasPermission(currentUser?.role, 'organizations.manage.all');

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Organization directory</CardTitle>
          <CardDescription>Manage cooperative tenants across BUKTRAMCO operations</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
            <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search organizations..." className="h-9 w-56 pl-8 text-xs" />
          </div>
          {canManageOrgs && <Button size="sm" onClick={onOpenNewOrg}><Plus size={14} /> Add organization</Button>}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>Region</TableHead>
              <TableHead>EV units</TableHead>
              <TableHead>Members</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleOrganizations.map(org => (
              <TableRow key={org.id}>
                <TableCell>
                  <div className="font-extrabold text-[#12332c]">{org.name}</div>
                  <div className="text-[10.5px] font-medium text-[#6d8c83]">{org.id}</div>
                </TableCell>
                <TableCell className="text-xs font-medium">{org.region}</TableCell>
                <TableCell className="text-xs font-extrabold tabular-nums text-[#184a3a]">{org.units}</TableCell>
                <TableCell className="text-xs tabular-nums">{org.members}</TableCell>
                <TableCell><OrganizationStatusBadge status={org.status} /></TableCell>
                <TableCell className="text-xs text-[#607f76]">{org.scope}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
