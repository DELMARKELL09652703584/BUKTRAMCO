import React from 'react';
import { CheckCircle2, Eye, Plus, RotateCcw } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import {
  EXCLUDED_RBAC_ROLES,
  PERMISSION_MODULES,
  readablePermission,
} from '@/app/rbacCatalog.js';
import { AdminSearchInput } from '@/components/admin/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { apiRequest } from '@/lib/api.js';
import { cn } from '@/lib/utils.js';

function ModuleCheckbox({ checked, indeterminate, onChange, label }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-500 hover:text-zinc-900">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-zinc-300 accent-[#2c63ea] cursor-pointer"
      />
      <span>{label}</span>
    </label>
  );
}

/**
 * Unified Role Management page:
 * - Clean role cards showing Assigned Staff, Permissions count, Permission Set pills, Edit & Remove
 * - Unified Add / Edit Role modal with grouped 2-column checkboxes and separated Create / Edit / Action permissions
 * - Excludes system-fixed roles (Super Admin, Cooperative Admin, Driver, Passenger)
 */
export default function RolesPage() {
  const { currentUser, users = [], pushToast } = useApp();
  const canManageRoles = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [query, setQuery] = React.useState('');
  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);
  const [statusBanner, setStatusBanner] = React.useState('');

  // Unified Add / Edit modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState(null); // null => Add Role
  const [roleName, setRoleName] = React.useState('');
  const [roleDescription, setRoleDescription] = React.useState('');
  const [selectedPerms, setSelectedPerms] = React.useState([]);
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

  const allRoles = React.useMemo(
    () => [
      ...Object.keys(ROLE_META)
        .filter(key => !EXCLUDED_RBAC_ROLES.has(key))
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
    ],
    [liveRolePerms, customRoles],
  );

  const normalized = query.trim().toLowerCase();
  const visibleRoles = allRoles.filter(role => {
    if (!normalized) return true;
    return role.label.toLowerCase().includes(normalized)
      || (role.classification || '').toLowerCase().includes(normalized)
      || role.permissions.some(p => readablePermission(p).toLowerCase().includes(normalized));
  });

  function openAddModal() {
    setEditingRole(null);
    setRoleName('');
    setRoleDescription('');
    setSelectedPerms(['platform.overview.read', 'bookings.read.own']);
    setModalOpen(true);
  }

  function openEditModal(role) {
    setEditingRole(role);
    setRoleName(role.label || '');
    setRoleDescription(role.classification || '');
    setSelectedPerms([...(role.permissions || [])]);
    setModalOpen(true);
  }

  function togglePerm(permId) {
    setSelectedPerms(prev => (prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]));
  }

  function toggleModuleAll(moduleItem) {
    const ids = moduleItem.permissions.map(p => p.id);
    const allChecked = ids.every(id => selectedPerms.includes(id));
    if (allChecked) {
      setSelectedPerms(prev => prev.filter(id => !ids.includes(id)));
    } else {
      setSelectedPerms(prev => [...new Set([...prev, ...ids])]);
    }
  }

  function applyViewOnlyPreset() {
    const viewIds = PERMISSION_MODULES.flatMap(m =>
      m.permissions
        .filter(p => p.label.startsWith('View ') || p.label.startsWith('Access '))
        .map(p => p.id),
    );
    setSelectedPerms([...new Set(viewIds)]);
  }

  function resetModalPerms() {
    if (editingRole) {
      const defaults = !editingRole.isCustom && ROLE_PERMISSIONS[editingRole.key]
        ? ROLE_PERMISSIONS[editingRole.key]
        : editingRole.permissions || [];
      setSelectedPerms([...defaults]);
    } else {
      setSelectedPerms([]);
    }
  }

  async function handleSaveRole(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRole) {
        await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(editingRole.key)}/permissions`, {
          method: 'PATCH',
          body: {
            ...(editingRole.isCustom ? { label: roleName.trim(), classification: roleDescription.trim() } : {}),
            permissions: selectedPerms,
          },
        });
        setStatusBanner('Role updated successfully.');
        pushToast(`Updated "${editingRole.label}" (${selectedPerms.length} permissions).`);
      } else {
        await apiRequest('/api/v1/admin/roles', {
          method: 'POST',
          body: {
            label: roleName.trim(),
            classification: roleDescription.trim() || 'Custom cooperative role',
            platform: 'Web',
            permissions: selectedPerms,
          },
        });
        setStatusBanner('Role created successfully.');
        pushToast(`Created role "${roleName.trim()}".`);
      }
      setModalOpen(false);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveRole(role) {
    try {
      await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(role.key)}`, { method: 'DELETE' });
      setStatusBanner(`Role "${role.label}" removed.`);
      pushToast(`Removed role "${role.label}".`);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdminSearchInput value={query} onChange={setQuery} placeholder="Search roles or permissions..." />
        {canManageRoles && (
          <Button
            size="sm"
            onClick={openAddModal}
            className="h-9 gap-1.5 rounded-full bg-[#2c63ea] px-4 text-[13px] font-medium text-white hover:bg-[#1f51cf]"
          >
            <Plus size={14} /> Add Role
          </Button>
        )}
      </div>

      {/* Inline Success Banner (matches screenshot #1) */}
      {statusBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/70 px-4 py-3 text-[13px] font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            {statusBanner}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner('')}
            className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Role Cards Grid (matches screenshot #1) */}
      <div className="grid gap-4 md:grid-cols-2">
        {visibleRoles.map(role => {
          const staffCount = memberCountByRole[role.key] || 0;
          const visiblePills = role.permissions.slice(0, 6);
          const extraCount = Math.max(0, role.permissions.length - visiblePills.length);

          return (
            <div
              key={role.key}
              className="flex flex-col rounded-2xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-[15px] font-semibold text-zinc-950">{role.label}</h2>
                    {role.isCustom && (
                      <Badge variant="secondary" className="text-[10px] font-medium">Custom</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-zinc-500">
                    {role.classification || 'No description provided.'}
                  </p>
                  <p className="mt-1 text-[11.5px] text-zinc-400 tabular-nums">
                    {staffCount} staff assigned
                  </p>
                </div>

                {canManageRoles && (
                  <div className="flex shrink-0 items-center gap-3 pt-0.5 text-[13px] font-medium">
                    <button
                      type="button"
                      onClick={() => openEditModal(role)}
                      className="text-[#2c63ea] transition-colors hover:text-[#1f51cf] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    {role.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRole(role)}
                        className="text-rose-600 transition-colors hover:text-rose-700 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Card Body: Stat Tiles + Permission Set Pills */}
              <div className="flex-1 space-y-4 px-5 py-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-zinc-50 px-3.5 py-2.5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                      Assigned Staff
                    </div>
                    <div className="mt-1 text-lg font-bold text-zinc-950 tabular-nums">
                      {staffCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 px-3.5 py-2.5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                      Permissions
                    </div>
                    <div className="mt-1 text-lg font-bold text-zinc-950 tabular-nums">
                      {role.permissions.length}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
                    Permission Set
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {visiblePills.length ? (
                      <>
                        {visiblePills.map(permId => (
                          <span
                            key={permId}
                            className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11.5px] font-medium text-zinc-700"
                          >
                            {readablePermission(permId)}
                          </span>
                        ))}
                        {extraCount > 0 && (
                          <button
                            type="button"
                            onClick={() => canManageRoles && openEditModal(role)}
                            className="inline-flex rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 cursor-pointer"
                          >
                            +{extraCount} more
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-zinc-400">No permissions assigned yet.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unified Add / Edit Role Modal (matches screenshot #2) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-zinc-950">
              {editingRole ? `Edit Role — ${editingRole.label}` : 'Add Role'}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-zinc-500">
              Set the role name, description, and permissions for staff assignments.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRole} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rm-name" className="text-[13px] font-medium text-zinc-800">
                Role Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="rm-name"
                value={roleName}
                onChange={e => setRoleName(e.target.value)}
                disabled={Boolean(editingRole && !editingRole.isCustom)}
                placeholder="e.g. Assistant Cashier"
                className="h-10 rounded-xl border-zinc-200"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rm-desc" className="text-[13px] font-medium text-zinc-800">
                Description
              </Label>
              <textarea
                id="rm-desc"
                rows={2}
                value={roleDescription}
                onChange={e => setRoleDescription(e.target.value)}
                disabled={Boolean(editingRole && !editingRole.isCustom)}
                placeholder="Describe what this staff role is responsible for..."
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none disabled:bg-zinc-50 disabled:text-zinc-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="text-[13px] font-medium text-zinc-800">Select Permissions</Label>
                  <p className="text-[11.5px] text-zinc-400">{selectedPerms.length} permissions selected</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={applyViewOnlyPreset}
                    className="h-7.5 gap-1 rounded-lg border-zinc-200 px-2.5 text-xs text-zinc-700"
                  >
                    <Eye size={12} /> View only
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={resetModalPerms}
                    className="h-7.5 gap-1 rounded-lg border-zinc-200 px-2.5 text-xs text-zinc-700"
                  >
                    <RotateCcw size={12} /> Reset
                  </Button>
                </div>
              </div>

              <div className="mobile-scroll max-h-[320px] space-y-5 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50/40 p-4">
                {PERMISSION_MODULES.map(mod => {
                  const ids = mod.permissions.map(p => p.id);
                  const checkedCount = ids.filter(id => selectedPerms.includes(id)).length;
                  const allChecked = checkedCount === ids.length;
                  const someChecked = checkedCount > 0 && !allChecked;

                  return (
                    <div key={mod.key} className="space-y-2.5">
                      <ModuleCheckbox
                        label={mod.label}
                        checked={allChecked}
                        indeterminate={someChecked}
                        onChange={() => toggleModuleAll(mod)}
                      />
                      <div className="grid gap-y-2 gap-x-4 pl-6 sm:grid-cols-2">
                        {mod.permissions.map(perm => {
                          const checked = selectedPerms.includes(perm.id);
                          return (
                            <label
                              key={perm.id}
                              className={cn(
                                'inline-flex cursor-pointer items-center gap-2.5 text-[13px] transition-colors',
                                checked ? 'font-medium text-zinc-950' : 'text-zinc-600 hover:text-zinc-900',
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePerm(perm.id)}
                                className="h-4 w-4 rounded border-zinc-300 accent-[#2c63ea] cursor-pointer"
                              />
                              <span>{perm.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-full border-zinc-200 px-4 text-[13px]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="h-9 rounded-full bg-[#2c63ea] px-5 text-[13px] font-medium text-white hover:bg-[#1f51cf]"
              >
                {saving ? 'Saving...' : 'Save Role'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
