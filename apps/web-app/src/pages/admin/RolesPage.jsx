import React from 'react';
import { ArrowRight, Plus, Shield, Trash2 } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ACCOUNT_CREATION_MATRIX, ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import { CREATOR_NOTES, PERMISSION_GROUPS } from '@/app/rbacCatalog.js';
import { AdminSearchInput } from '@/components/admin/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { apiRequest } from '@/lib/api.js';
import { cn } from '@/lib/utils.js';

/**
 * Dedicated Roles Management Page:
 * View all 10 built-in BUKTRAMCO roles + create/remove custom cooperative roles.
 */
export default function RolesPage({ onManagePermissions }) {
  const { currentUser, pushToast } = useApp();
  const canManageRoles = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [query, setQuery] = React.useState('');
  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [newLabel, setNewLabel] = React.useState('');
  const [newCode, setNewCode] = React.useState('');
  const [newClassification, setNewClassification] = React.useState('Custom cooperative role');
  const [newPerms, setNewPerms] = React.useState(['platform.overview.read', 'bookings.read.own']);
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

  async function handleCreateRole(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/v1/admin/roles', {
        method: 'POST',
        body: {
          label: newLabel.trim(),
          code: newCode.trim() || undefined,
          classification: newClassification.trim(),
          platform: 'Web',
          permissions: newPerms,
        },
      });
      pushToast(`Custom role "${newLabel.trim()}" created.`);
      setNewLabel('');
      setNewCode('');
      setNewPerms(['platform.overview.read', 'bookings.read.own']);
      setCreateOpen(false);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCustomRole(role) {
    try {
      await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(role.key)}`, { method: 'DELETE' });
      pushToast(`Deleted custom role "${role.label}".`);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  const EXCLUDED_ROLES = new Set(['super_admin', 'driver', 'passenger']);
  const normalized = query.trim().toLowerCase();
  const allRoles = [
    ...Object.keys(ROLE_META)
      .filter(key => !EXCLUDED_ROLES.has(key))
      .map(key => ({
        key,
        ...ROLE_META[key],
        isCustom: false,
        permissions: liveRolePerms[key] || ROLE_PERMISSIONS[key] || [],
      })),
    ...customRoles.map(r => ({
      ...r,
      isCustom: true,
      permissions: r.permissions || [],
    })),
  ].filter(role => {
    if (!normalized) return true;
    return role.label.toLowerCase().includes(normalized)
      || role.code.toLowerCase().includes(normalized)
      || role.classification.toLowerCase().includes(normalized);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
        <div className="flex items-start gap-2.5 text-xs text-zinc-600">
          <Shield size={16} className="mt-0.5 shrink-0 text-zinc-900" />
          <div>
            <strong className="text-zinc-950">Cooperative Staff Roles Directory:</strong>{' '}
            7 built-in cooperative staff roles + {customRoles.length} custom role{customRoles.length === 1 ? '' : 's'} (Super Admin, Driver &amp; Passenger are system-fixed).
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search roles..." />
          {canManageRoles && (
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-9 gap-1.5 rounded-lg bg-zinc-950 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Plus size={14} /> Create Role
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {allRoles.map(role => {
          const creates = ACCOUNT_CREATION_MATRIX[role.key] || [];
          return (
            <Card key={role.key} className="admin-surface-card flex flex-col">
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 border-b border-zinc-100 pb-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="rounded-md bg-zinc-50 font-mono text-[10.5px] font-semibold text-zinc-900">
                      {role.code}
                    </Badge>
                    <CardTitle className="truncate text-[15px] font-semibold text-zinc-950">
                      {role.label}
                    </CardTitle>
                    {role.isCustom && <Badge variant="secondary" className="text-[10px]">Custom</Badge>}
                  </div>
                  <CardDescription className="mt-1 text-xs text-zinc-500">
                    {role.classification} · {role.platform}
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="shrink-0 text-[10.5px] font-semibold tabular-nums">
                  {role.permissions.length} perms
                </Badge>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between space-y-3 pt-3.5">
                <div className="space-y-2 text-xs text-zinc-600">
                  <div className="text-[11.5px] text-zinc-500">
                    {role.isCustom ? `Created by ${role.createdBy || 'Cooperative Admin'}` : CREATOR_NOTES[role.key]}
                  </div>
                  {creates.length > 0 && (
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11.5px] text-zinc-700">
                      <strong className="text-zinc-950">Can provision:</strong>{' '}
                      {creates.map(r => ROLE_META[r]?.label || r).join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onManagePermissions?.(role.key)}
                    className="h-8 flex-1 gap-1.5 rounded-lg border-zinc-200 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                  >
                    Manage Permissions <ArrowRight size={12} />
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
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create Custom Role Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-zinc-950">Create Custom Cooperative Role</DialogTitle>
            <DialogDescription>
              Create a new role for BUKTRAMCO staff and select its initial permissions.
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
                <Label htmlFor="role-code">Short Code</Label>
                <Input
                  id="role-code"
                  value={newCode}
                  onChange={e => setNewCode(e.target.value.toUpperCase().slice(0, 4))}
                  placeholder="AC"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="role-class">Classification</Label>
              <Input
                id="role-class"
                value={newClassification}
                onChange={e => setNewClassification(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Initial Permissions ({newPerms.length} selected)</Label>
              <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
                {PERMISSION_GROUPS.map(group => (
                  <div key={group.module} className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {group.module}
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {group.items.map(item => {
                        const checked = newPerms.includes(item.id);
                        return (
                          <label
                            key={item.id}
                            className={cn(
                              'flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs',
                              checked ? 'border-zinc-950 bg-zinc-50 text-zinc-950' : 'border-zinc-200 text-zinc-600',
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setNewPerms(prev => (prev.includes(item.id) ? prev.filter(p => p !== item.id) : [...prev, item.id]))
                              }
                              className="h-3.5 w-3.5 accent-zinc-950"
                            />
                            <span className="flex-1 truncate font-medium">{item.label}</span>
                            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500">
                              {item.action}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-zinc-950 text-white hover:bg-zinc-800">
                {saving ? 'Creating...' : 'Create Role'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
