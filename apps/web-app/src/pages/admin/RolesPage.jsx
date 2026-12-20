import React from 'react';
import { ArrowLeft, KeyRound, Plus, RotateCcw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import {
  CRUD_MATRIX_MODULES,
  EXCLUDED_RBAC_ROLES,
  MATRIX_COLS,
  MATRIX_ROWS,
} from '@/app/rbacCatalog.js';
import { AdminSearchInput } from '@/components/admin/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.jsx';
import { Input, Textarea } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { apiRequest } from '@/lib/api.js';
import { cn } from '@/lib/utils.js';

const FILTER_TABS = [
  { id: 'all', label: 'All roles' },
  { id: 'builtin', label: 'Built-in' },
  { id: 'custom', label: 'Custom' },
];

const PERMISSION_GROUPS = [
  { label: 'Operations', moduleKeys: ['dashboard', 'bookings', 'support'] },
  { label: 'Fleet and driver services', moduleKeys: ['fleet', 'drivers', 'ev_charging'] },
  { label: 'Finance and compliance', moduleKeys: ['payments', 'remittances', 'audit'] },
  { label: 'Administration', moduleKeys: ['fares', 'staff'] },
];

const PERMISSION_ACTIONS = [
  ['view', 'View'],
  ['create', 'Create'],
  ['edit', 'Edit'],
  ['action', 'Action'],
  ['export', 'Export'],
];

function getPermissionActions(module) {
  const actions = [];
  for (const [field, label] of PERMISSION_ACTIONS) {
    const key = module[field];
    if (!key) continue;

    const existing = actions.find(action => action.key === key);
    if (existing) {
      existing.label = `${existing.label} & ${label.toLowerCase()}`;
    } else {
      actions.push({ key, label });
    }
  }
  return actions;
}

function matrixBadgeClass(code) {
  if (code === 'A') return 'border border-emerald-200/80 bg-emerald-50 text-emerald-700';
  if (code === 'V') return 'border border-zinc-200 bg-zinc-100 text-zinc-700';
  if (code === 'L') return 'border border-amber-200/80 bg-amber-50 text-amber-700';
  if (code === 'T') return 'bg-zinc-900 text-white';
  return 'text-zinc-300';
}

function getRoleModules(permissions) {
  const permissionSet = new Set(permissions);
  return CRUD_MATRIX_MODULES.filter(module =>
    PERMISSION_ACTIONS.some(([field]) => module[field] && permissionSet.has(module[field])),
  ).map(module => module.module);
}

export default function RolesPage() {
  const { currentUser, users = [], pushToast } = useApp();
  const canManageRoles = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [query, setQuery] = React.useState('');
  const [filterKind, setFilterKind] = React.useState('all');
  const [viewMode, setViewMode] = React.useState('roles');
  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState(null);
  const [newLabel, setNewLabel] = React.useState('');
  const [newCode, setNewCode] = React.useState('');
  const [newClassification, setNewClassification] = React.useState('');
  const [cloneFromKey, setCloneFromKey] = React.useState('');
  const [draftPerms, setDraftPerms] = React.useState([]);
  const [saving, setSaving] = React.useState(false);

  const loadRoles = React.useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/admin/roles');
      if (res?.rolePermissions) setLiveRolePerms(res.rolePermissions);
      if (Array.isArray(res?.customRoles)) setCustomRoles(res.customRoles);
    } catch {
      // Built-in roles remain available when the roles endpoint is offline.
    }
  }, []);

  React.useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const memberCountByRole = React.useMemo(() => {
    const counts = {};
    for (const user of users) {
      counts[user.role] = (counts[user.role] || 0) + 1;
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
      ...customRoles.map(role => ({
        ...role,
        isCustom: true,
        permissions: role.permissions || [],
      })),
    ],
    [liveRolePerms, customRoles],
  );

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRoles = allRoles.filter(role => {
    if (filterKind === 'builtin' && role.isCustom) return false;
    if (filterKind === 'custom' && !role.isCustom) return false;
    if (!normalizedQuery) return true;
    return [role.label, role.code, role.classification]
      .filter(Boolean)
      .some(value => value.toLowerCase().includes(normalizedQuery));
  });

  function openCreateDialog() {
    setEditingRole(null);
    setNewLabel('');
    setNewCode('');
    setNewClassification('Custom cooperative role');
    setCloneFromKey('');
    setDraftPerms(['platform.overview.read', 'bookings.read.own']);
    setEditorOpen(true);
  }

  function openPermissionsDialog(role) {
    setEditingRole(role);
    setDraftPerms([...role.permissions]);
    setEditorOpen(true);
  }

  function closeEditor(open) {
    setEditorOpen(open);
    if (!open && !saving) setEditingRole(null);
  }

  function togglePermission(permission) {
    setDraftPerms(current => (
      current.includes(permission)
        ? current.filter(item => item !== permission)
        : [...current, permission]
    ));
  }

  function applyReadOnlyPreset() {
    setDraftPerms([...new Set([
      'platform.overview.read',
      ...CRUD_MATRIX_MODULES.map(module => module.view).filter(Boolean),
    ])]);
  }

  function resetPermissions() {
    if (editingRole && !editingRole.isCustom && ROLE_PERMISSIONS[editingRole.key]) {
      setDraftPerms([...ROLE_PERMISSIONS[editingRole.key]]);
      return;
    }
    setDraftPerms(editingRole ? [...editingRole.permissions] : ['platform.overview.read', 'bookings.read.own']);
  }

  async function handleSaveRole(event) {
    event.preventDefault();
    if (!canManageRoles) return;

    setSaving(true);
    try {
      if (editingRole) {
        await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(editingRole.key)}/permissions`, {
          method: 'PATCH',
          body: { permissions: draftPerms },
        });
        pushToast(`Saved ${draftPerms.length} permissions for ${editingRole.label}.`);
      } else {
        await apiRequest('/api/v1/admin/roles', {
          method: 'POST',
          body: {
            label: newLabel.trim(),
            code: newCode.trim() || undefined,
            classification: newClassification.trim() || 'Custom cooperative role',
            platform: 'Web',
            permissions: draftPerms,
          },
        });
        pushToast(`Role "${newLabel.trim()}" created with ${draftPerms.length} permissions.`);
      }

      await loadRoles();
      setEditorOpen(false);
      setEditingRole(null);
    } catch (error) {
      pushToast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCustomRole(role) {
    try {
      await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(role.key)}`, { method: 'DELETE' });
      pushToast(`Removed custom role "${role.label}".`);
      await loadRoles();
    } catch (error) {
      pushToast(error.message, 'error');
    }
  }

  const selectedPermissionCount = draftPerms.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'roles' ? (
            <>
              <AdminSearchInput value={query} onChange={setQuery} placeholder="Search roles..." />
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5" aria-label="Filter roles">
                {FILTER_TABS.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterKind(tab.id)}
                    aria-pressed={filterKind === tab.id}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      filterKind === tab.id
                        ? 'bg-white text-zinc-950 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-900',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setViewMode('roles')}
              className="h-9 gap-1.5 rounded-lg"
            >
              <ArrowLeft size={14} /> Back to roles
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {viewMode === 'roles' && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setViewMode('compare')}
                className="h-9 gap-1.5 rounded-lg"
              >
                <ShieldCheck size={14} /> Compare access
              </Button>
              {canManageRoles && (
                <Button
                  type="button"
                  size="sm"
                  onClick={openCreateDialog}
                  className="h-9 gap-1.5 rounded-lg"
                >
                  <Plus size={14} /> Add role
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {viewMode === 'roles' ? (
        filteredRoles.length ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filteredRoles.map(role => {
              const permissionModules = getRoleModules(role.permissions);
              const members = memberCountByRole[role.key] || 0;

              return (
                <article
                  key={role.key}
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="inline-flex h-9 min-w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 px-2 font-mono text-[11px] font-semibold text-zinc-700">
                        {role.code}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-zinc-950">{role.label}</h2>
                          <Badge
                            variant={role.isCustom ? 'secondary' : 'outline'}
                            className="text-[10px] font-medium"
                          >
                            {role.isCustom ? 'Custom' : 'Built-in'}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                          {role.classification || 'No description provided.'}
                        </p>
                      </div>
                    </div>
                    {canManageRoles && role.isCustom && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteCustomRole(role)}
                        aria-label={`Remove ${role.label}`}
                        className="h-8 w-8 shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 px-5 pb-4">
                    <div className="rounded-xl bg-zinc-50 px-3.5 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Assigned staff</div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-lg font-semibold leading-none tabular-nums text-zinc-900">
                        <Users size={15} className="text-zinc-400" />
                        {members}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 px-3.5 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Permissions</div>
                      <div className="mt-1.5 text-lg font-semibold leading-none tabular-nums text-zinc-900">
                        {role.permissions.length}
                        <span className="ml-1 text-xs font-medium text-zinc-500">granted</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-zinc-100 px-5 py-4">
                    <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
                      Permission set
                    </div>
                    <div className="flex min-h-6 flex-wrap gap-1.5">
                      {permissionModules.length ? (
                        <>
                          {permissionModules.slice(0, 4).map(module => (
                            <span
                              key={module}
                              className="inline-flex max-w-full items-center rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-medium leading-tight text-zinc-700"
                            >
                              {module}
                            </span>
                          ))}
                          {permissionModules.length > 4 && (
                            <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-medium text-zinc-600">
                              +{permissionModules.length - 4} more
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-zinc-500">No permissions assigned</span>
                      )}
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openPermissionsDialog(role)}
                        disabled={!canManageRoles}
                        className="h-8 gap-1.5 rounded-lg px-3 text-xs"
                      >
                        <KeyRound size={13} /> Edit permissions
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-5 py-12 text-center">
            <h2 className="text-sm font-semibold text-zinc-900">No roles match this view</h2>
            <p className="mt-1 text-xs text-zinc-500">Try another search or filter to see more roles.</p>
          </div>
        )
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <div className="min-w-[700px]">
            <div className="border-b border-zinc-100 px-4 py-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                <ShieldCheck size={16} /> BUKTRAMCO access matrix
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">A = Authorized</span>
                <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-zinc-700">V = View only</span>
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-700">L = Limited</span>
                <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-white">T = Technical</span>
                <span className="rounded-md bg-zinc-50 px-2 py-0.5 text-zinc-500">— = Restricted</span>
              </div>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th scope="col" className="px-4 py-3">Module</th>
                  {MATRIX_COLS.map(column => (
                    <th key={column} scope="col" className="px-3 py-3 text-center">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATRIX_ROWS.map(([moduleName, ...codes]) => (
                  <tr key={moduleName} className="border-t border-zinc-100">
                    <th scope="row" className="px-4 py-3 font-medium text-zinc-900">{moduleName}</th>
                    {codes.map((code, index) => (
                      <td key={`${moduleName}-${MATRIX_COLS[index]}`} className="px-3 py-2.5 text-center">
                        <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold', matrixBadgeClass(code))}>
                          {code}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={editorOpen} onOpenChange={closeEditor}>
        <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 border-b border-zinc-100 px-5 py-5 sm:px-6">
            <DialogTitle className="text-zinc-950">
              {editingRole ? `Permissions · ${editingRole.label}` : 'Add role'}
            </DialogTitle>
            <DialogDescription>
              {editingRole
                ? 'Review and update the access granted to this staff role.'
                : 'Set the role name, description, and permissions for staff assignments.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRole} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {!editingRole && (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_112px]">
                    <div className="space-y-1.5">
                      <Label htmlFor="role-label">Role name <span className="text-rose-600">*</span></Label>
                      <Input
                        id="role-label"
                        value={newLabel}
                        onChange={event => setNewLabel(event.target.value)}
                        placeholder="e.g. Assistant Cashier"
                        maxLength={60}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="role-code">Code</Label>
                      <Input
                        id="role-code"
                        value={newCode}
                        onChange={event => setNewCode(event.target.value.toUpperCase().slice(0, 4))}
                        placeholder="AC"
                        maxLength={4}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="role-description">Description</Label>
                    <Textarea
                      id="role-description"
                      value={newClassification}
                      onChange={event => setNewClassification(event.target.value)}
                      placeholder="What should staff with this role be responsible for?"
                      maxLength={160}
                      rows={2}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="role-clone">Copy permissions from</Label>
                    <select
                      id="role-clone"
                      value={cloneFromKey}
                      onChange={event => {
                        const nextKey = event.target.value;
                        setCloneFromKey(nextKey);
                        if (nextKey) {
                          const sourceRole = allRoles.find(role => role.key === nextKey);
                          if (sourceRole) setDraftPerms([...sourceRole.permissions]);
                        } else {
                          setDraftPerms(['platform.overview.read', 'bookings.read.own']);
                        }
                      }}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0b1f3a] outline-none transition focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/15"
                    >
                      <option value="">Start with basic access</option>
                      {allRoles.map(role => (
                        <option key={role.key} value={role.key}>
                          {role.code} · {role.label} ({role.permissions.length} permissions)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <section aria-labelledby="permissions-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 id="permissions-heading" className="text-sm font-semibold text-zinc-900">Select permissions</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">{selectedPermissionCount} permissions selected</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={applyReadOnlyPreset} className="h-8 rounded-lg px-2.5 text-[11px]">
                      View only
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={resetPermissions} className="h-8 gap-1 rounded-lg px-2.5 text-[11px]">
                      <RotateCcw size={12} /> Reset
                    </Button>
                  </div>
                </div>

                <div className="space-y-5 rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-4 sm:px-4">
                  {PERMISSION_GROUPS.map(group => {
                    const modules = group.moduleKeys
                      .map(key => CRUD_MATRIX_MODULES.find(module => module.key === key))
                      .filter(Boolean);

                    return (
                      <fieldset key={group.label}>
                        <legend className="mb-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-zinc-500">
                          {group.label}
                        </legend>
                        <div className="divide-y divide-zinc-200/80">
                          {modules.map(module => (
                            <div key={module.key} className="grid gap-2 py-3 first:pt-1 last:pb-1 sm:grid-cols-[minmax(130px,1fr)_minmax(0,2fr)] sm:items-start">
                              <div>
                                <div className="text-xs font-medium text-zinc-900">{module.module}</div>
                                <div className="mt-0.5 text-[10px] leading-relaxed text-zinc-500">{module.description}</div>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                                {getPermissionActions(module).map(action => (
                                  <label
                                    key={action.key}
                                    className={cn(
                                      'inline-flex min-h-8 items-center gap-2 rounded-lg px-2 text-[11px] text-zinc-700 transition-colors',
                                      canManageRoles ? 'cursor-pointer hover:bg-white' : 'cursor-not-allowed opacity-60',
                                    )}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={draftPerms.includes(action.key)}
                                      disabled={!canManageRoles}
                                      onChange={() => togglePermission(action.key)}
                                      className="h-4 w-4 shrink-0 rounded border-zinc-300 accent-[#2563eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30"
                                    />
                                    <span>{action.label}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-zinc-100 bg-white px-5 py-4 sm:px-6">
              <Button type="button" variant="outline" onClick={() => closeEditor(false)} disabled={saving} className="rounded-lg">
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !canManageRoles} className="rounded-lg">
                {saving ? 'Saving...' : editingRole ? 'Save permissions' : 'Save role'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
