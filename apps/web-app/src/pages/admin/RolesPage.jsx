import React from 'react';
import { ArrowRight, Plus, Trash2, Users } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import { ALL_MANAGED_PERMISSION_KEYS, EXCLUDED_RBAC_ROLES } from '@/app/rbacCatalog.js';
import { AdminSearchInput } from '@/components/admin/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { apiRequest } from '@/lib/api.js';
import { cn } from '@/lib/utils.js';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'builtin', label: 'Built-in' },
  { id: 'custom', label: 'Custom' },
];

/**
 * Clean Shadcn Data Table for Cooperative Staff Roles (EX, OM, FO, DP, FM, CS + Custom Roles).
 * Super Admin, Cooperative Admin, Driver, and Passenger are system-fixed and excluded.
 */
export default function RolesPage({ onManagePermissions }) {
  const { currentUser, users = [], pushToast } = useApp();
  const canManageRoles = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [query, setQuery] = React.useState('');
  const [filterKind, setFilterKind] = React.useState('all');
  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [newLabel, setNewLabel] = React.useState('');
  const [newCode, setNewCode] = React.useState('');
  const [newClassification, setNewClassification] = React.useState('Custom cooperative role');
  const [cloneFromKey, setCloneFromKey] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const loadRoles = React.useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/admin/roles');
      if (res?.rolePermissions) setLiveRolePerms(res.rolePermissions);
      if (Array.isArray(res?.customRoles)) setCustomRoles(res.customRoles);
    } catch {
      // Fallback to built-in roles when offline
    }
  }, []);

  React.useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const memberCountByRole = React.useMemo(() => {
    const counts = {};
    for (const u of users) {
      counts[u.role] = (counts[u.role] || 0) + 1;
    }
    return counts;
  }, [users]);

  const builtinRoles = React.useMemo(
    () =>
      Object.keys(ROLE_META)
        .filter(key => !EXCLUDED_RBAC_ROLES.has(key))
        .map(key => ({
          key,
          ...ROLE_META[key],
          isCustom: false,
          permissions: liveRolePerms[key] || ROLE_PERMISSIONS[key] || [],
        })),
    [liveRolePerms],
  );

  const allRoles = React.useMemo(
    () => [
      ...builtinRoles,
      ...customRoles.map(r => ({
        ...r,
        isCustom: true,
        permissions: r.permissions || [],
      })),
    ],
    [builtinRoles, customRoles],
  );

  const normalized = query.trim().toLowerCase();
  const filteredRoles = allRoles.filter(role => {
    if (filterKind === 'builtin' && role.isCustom) return false;
    if (filterKind === 'custom' && !role.isCustom) return false;
    if (!normalized) return true;
    return role.label.toLowerCase().includes(normalized)
      || role.code.toLowerCase().includes(normalized)
      || role.classification.toLowerCase().includes(normalized);
  });

  async function handleCreateRole(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const clonedPerms = cloneFromKey
        ? (liveRolePerms[cloneFromKey] || ROLE_PERMISSIONS[cloneFromKey] || [])
        : ['platform.overview.read', 'bookings.read.own'];

      const res = await apiRequest('/api/v1/admin/roles', {
        method: 'POST',
        body: {
          label: newLabel.trim(),
          code: newCode.trim() || undefined,
          classification: newClassification.trim(),
          platform: 'Web',
          permissions: clonedPerms,
        },
      });
      pushToast(`Role "${newLabel.trim()}" created with ${clonedPerms.length} permissions.`);
      setNewLabel('');
      setNewCode('');
      setCloneFromKey('');
      setCreateOpen(false);
      await loadRoles();
      if (res?.role?.key) {
        onManagePermissions?.(res.role.key);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCustomRole(role) {
    try {
      await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(role.key)}`, { method: 'DELETE' });
      pushToast(`Removed custom role "${role.label}".`);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search roles..." />
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
            {FILTER_TABS.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterKind(t.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  filterKind === t.id
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-500 hover:text-zinc-900',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {canManageRoles && (
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="h-9 gap-1.5 rounded-lg bg-zinc-950 text-[13px] font-medium text-white hover:bg-zinc-800"
          >
            <Plus size={14} /> Create Role
          </Button>
        )}
      </div>

      {/* Crisp Roles Data Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50/80 hover:bg-zinc-50/80">
              <TableHead className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Role</TableHead>
              <TableHead className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Scope / Classification</TableHead>
              <TableHead className="text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Members</TableHead>
              <TableHead className="text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Permissions</TableHead>
              <TableHead className="text-right text-[11px] font-medium uppercase tracking-wider text-zinc-500">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRoles.length ? filteredRoles.map(role => {
              const members = memberCountByRole[role.key] || 0;
              return (
                <TableRow key={role.key} className="border-zinc-100 hover:bg-zinc-50/60">
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 font-mono text-[11px] font-semibold text-zinc-900">
                        {role.code}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-950">{role.label}</span>
                          {role.isCustom && (
                            <Badge variant="secondary" className="text-[10px] font-medium">Custom</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[13px] text-zinc-500">{role.classification}</TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 tabular-nums">
                      <Users size={12} className="text-zinc-400" />
                      {members}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-medium text-zinc-700 tabular-nums">
                      {role.permissions.length} / {ALL_MANAGED_PERMISSION_KEYS.length}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onManagePermissions?.(role.key)}
                        className="h-8 gap-1 rounded-lg border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                      >
                        Permissions <ArrowRight size={12} />
                      </Button>
                      {canManageRoles && role.isCustom && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteCustomRole(role)}
                          aria-label={`Delete ${role.label}`}
                          className="h-8 w-8 rounded-lg border-rose-200 p-0 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            }) : (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-xs text-zinc-500">
                  No staff roles matching your filter.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create Role Dialog with Clone Preset */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-zinc-950">Create Cooperative Staff Role</DialogTitle>
            <DialogDescription>
              Create a new staff role, optionally cloning permissions from an existing role, then fine-tune it in the Permissions matrix.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRole} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="role-label">Role Name</Label>
                <Input
                  id="role-label"
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="e.g. Assistant Cashier"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="role-code">Code</Label>
                <Input
                  id="role-code"
                  value={newCode}
                  onChange={e => setNewCode(e.target.value.toUpperCase().slice(0, 4))}
                  placeholder="AC"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="role-class">Scope / Description</Label>
              <Input
                id="role-class"
                value={newClassification}
                onChange={e => setNewClassification(e.target.value)}
                placeholder="e.g. Cash remittance verification and receipts"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="role-clone">Clone Permissions From (Optional)</Label>
              <select
                id="role-clone"
                value={cloneFromKey}
                onChange={e => setCloneFromKey(e.target.value)}
                className="h-9.5 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900"
              >
                <option value="">Start minimal (View portal &amp; bookings)</option>
                {allRoles.map(r => (
                  <option key={r.key} value={r.key}>
                    {r.code} · {r.label} ({r.permissions.length} permissions)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-zinc-950 text-white hover:bg-zinc-800">
                {saving ? 'Creating...' : 'Create & Configure Permissions'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
