import React from 'react';
import { Eye, Lock, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import {
  CRUD_MATRIX_MODULES,
  EXCLUDED_RBAC_ROLES,
  MATRIX_COLS,
  MATRIX_ROWS,
} from '@/app/rbacCatalog.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { apiRequest } from '@/lib/api.js';
import { cn } from '@/lib/utils.js';

function matrixBadgeClass(code) {
  if (code === 'A') return 'bg-emerald-50 text-emerald-700 border border-emerald-200/80';
  if (code === 'V') return 'bg-zinc-100 text-zinc-700 border border-zinc-200';
  if (code === 'L') return 'bg-amber-50 text-amber-700 border border-amber-200/80';
  if (code === 'T') return 'bg-zinc-900 text-white';
  return 'text-zinc-300';
}

function sameSet(a = [], b = []) {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every(x => setB.has(x));
}

/**
 * Master-Detail Interactive Module x Action CRUD Permissions Matrix.
 * Manages subordinate cooperative staff roles (EX, OM, FO, DP, FM, CS + Custom Roles).
 */
export default function PermissionsPage({ initialRoleKey = 'operations_manager' }) {
  const { currentUser, pushToast } = useApp();
  const canManagePerms = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [viewMode, setViewMode] = React.useState('editor'); // 'editor' | 'compare'
  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);
  const [selectedRoleKey, setSelectedRoleKey] = React.useState(
    EXCLUDED_RBAC_ROLES.has(initialRoleKey) ? 'operations_manager' : initialRoleKey,
  );
  const [draftPerms, setDraftPerms] = React.useState([]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (initialRoleKey && !EXCLUDED_RBAC_ROLES.has(initialRoleKey)) {
      setSelectedRoleKey(initialRoleKey);
    }
  }, [initialRoleKey]);

  const loadRoles = React.useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/admin/roles');
      if (res?.rolePermissions) setLiveRolePerms(res.rolePermissions);
      if (Array.isArray(res?.customRoles)) setCustomRoles(res.customRoles);
    } catch {
      // Fallback to built-in defaults when offline
    }
  }, []);

  React.useEffect(() => {
    loadRoles();
  }, [loadRoles]);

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

  const selectedRole = allRoles.find(r => r.key === selectedRoleKey) || allRoles[0];

  React.useEffect(() => {
    if (selectedRole) {
      setDraftPerms([...selectedRole.permissions]);
    }
  }, [selectedRole?.key, liveRolePerms, customRoles]);

  const isDirty = selectedRole ? !sameSet(draftPerms, selectedRole.permissions) : false;

  function togglePerm(permId) {
    if (!canManagePerms || !permId) return;
    setDraftPerms(prev => (prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]));
  }

  function toggleRow(row) {
    if (!canManagePerms) return;
    const rowPerms = [...new Set([row.view, row.create, row.edit, row.action, row.export].filter(Boolean))];
    const allChecked = rowPerms.every(p => draftPerms.includes(p));
    if (allChecked) {
      setDraftPerms(prev => prev.filter(p => !rowPerms.includes(p)));
    } else {
      setDraftPerms(prev => [...new Set([...prev, ...rowPerms])]);
    }
  }

  function applyReadOnlyPreset() {
    if (!canManagePerms) return;
    const viewOnlyPerms = [
      'platform.overview.read',
      ...CRUD_MATRIX_MODULES.map(m => m.view).filter(Boolean),
    ];
    setDraftPerms([...new Set(viewOnlyPerms)]);
  }

  function resetToDefault() {
    if (!canManagePerms || !selectedRole) return;
    if (!selectedRole.isCustom && ROLE_PERMISSIONS[selectedRole.key]) {
      setDraftPerms([...ROLE_PERMISSIONS[selectedRole.key]]);
    } else {
      setDraftPerms([...selectedRole.permissions]);
    }
  }

  async function handleSave() {
    if (!selectedRole || !canManagePerms) return;
    setSaving(true);
    try {
      await apiRequest(`/api/v1/admin/roles/${encodeURIComponent(selectedRole.key)}/permissions`, {
        method: 'PATCH',
        body: { permissions: draftPerms },
      });
      pushToast(`Saved ${draftPerms.length} permissions for ${selectedRole.label}.`);
      await loadRoles();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('editor')}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              viewMode === 'editor' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-500 hover:text-zinc-900',
            )}
          >
            Edit Role Permissions
          </button>
          <button
            type="button"
            onClick={() => setViewMode('compare')}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              viewMode === 'compare' ? 'bg-white text-zinc-950 shadow-2xs' : 'text-zinc-500 hover:text-zinc-900',
            )}
          >
            Compare All Roles
          </button>
        </div>

        {viewMode === 'editor' && canManagePerms && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={applyReadOnlyPreset}
              className="h-8 gap-1.5 rounded-lg border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Eye size={13} /> View Only Preset
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={resetToDefault}
              className="h-8 gap-1.5 rounded-lg border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <RotateCcw size={13} /> Reset Default
            </Button>
          </div>
        )}
      </div>

      {viewMode === 'editor' ? (
        <div className="grid gap-4 lg:grid-cols-[232px_1fr]">
          {/* Left Role Rail */}
          <div className="rounded-xl border border-zinc-200 bg-white p-2">
            <div className="px-2.5 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Staff Roles
            </div>
            <div className="space-y-0.5">
              {allRoles.map(role => {
                const active = role.key === selectedRole?.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    onClick={() => setSelectedRoleKey(role.key)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer',
                      active
                        ? 'bg-zinc-950 font-medium text-white'
                        : 'text-zinc-700 hover:bg-zinc-100',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn('font-mono text-[10px] font-semibold', active ? 'text-zinc-400' : 'text-zinc-400')}>
                        {role.code}
                      </span>
                      <span className="truncate">{role.label}</span>
                    </span>
                    <span className={cn('text-[11px] tabular-nums', active ? 'text-zinc-300' : 'text-zinc-400')}>
                      {role.permissions.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Module x Action CRUD Matrix Table */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-zinc-950">{selectedRole?.label}</span>
                  <Badge variant="secondary" className="text-[11px] font-medium tabular-nums">
                    {draftPerms.length} granted
                  </Badge>
                  {isDirty && (
                    <Badge variant="outline" className="border-amber-200 bg-amber-50 text-[11px] font-medium text-amber-700">
                      Unsaved changes
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-zinc-400">Click any module name to toggle the entire row</span>
              </div>

              <Table>
                <TableHeader>
                  <TableRow className="bg-zinc-50/80 hover:bg-zinc-50/80">
                    <TableHead className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Module</TableHead>
                    <TableHead className="w-24 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">View</TableHead>
                    <TableHead className="w-24 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Create</TableHead>
                    <TableHead className="w-24 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Edit</TableHead>
                    <TableHead className="w-32 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Action / Verify</TableHead>
                    <TableHead className="w-24 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-500">Export</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CRUD_MATRIX_MODULES.map(row => {
                    const isAudit = row.key === 'audit';
                    const renderCell = (permKey, labelOverride) => {
                      if (!permKey) {
                        if (isAudit && !labelOverride) {
                          return (
                            <span title={row.lockedNote} className="inline-flex items-center justify-center text-zinc-300">
                              <Lock size={13} />
                            </span>
                          );
                        }
                        return <span className="text-zinc-300">—</span>;
                      }
                      const checked = draftPerms.includes(permKey);
                      return (
                        <label className="inline-flex cursor-pointer flex-col items-center gap-0.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canManagePerms}
                            onChange={() => togglePerm(permKey)}
                            aria-label={`${row.module} ${labelOverride || permKey}`}
                            className="h-4 w-4 cursor-pointer accent-zinc-950"
                          />
                          {labelOverride && (
                            <span className="text-[10px] font-medium text-zinc-400">{labelOverride}</span>
                          )}
                        </label>
                      );
                    };

                    return (
                      <TableRow key={row.key} className="border-zinc-100 hover:bg-zinc-50/60">
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => toggleRow(row)}
                            className="text-left cursor-pointer group"
                          >
                            <div className="text-[13px] font-medium text-zinc-950 group-hover:underline">
                              {row.module}
                            </div>
                            <div className="text-[11.5px] text-zinc-400">{row.description}</div>
                          </button>
                        </TableCell>
                        <TableCell className="text-center">{renderCell(row.view)}</TableCell>
                        <TableCell className="text-center">{renderCell(row.create)}</TableCell>
                        <TableCell className="text-center">{renderCell(row.edit)}</TableCell>
                        <TableCell className="text-center">{renderCell(row.action, row.actionLabel)}</TableCell>
                        <TableCell className="text-center">{renderCell(row.export)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Sticky Unsaved Changes Bar */}
            {isDirty && canManagePerms && (
              <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white shadow-xl">
                <span className="text-xs font-medium">
                  Unsaved permission changes for <strong>{selectedRole?.label}</strong> ({draftPerms.length} active)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDraftPerms([...selectedRole.permissions])}
                    className="h-8 rounded-lg border-zinc-700 bg-transparent text-xs text-zinc-200 hover:bg-zinc-800 hover:text-white"
                  >
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={handleSave}
                    className="h-8 gap-1.5 rounded-lg bg-white text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                  >
                    <Save size={13} /> {saving ? 'Saving...' : 'Save Permissions'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Compare All Roles: Official 15-Module Matrix */
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 px-4 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <ShieldCheck size={16} /> BUKTRAMCO 15-Module Access Matrix Reference
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">A = Authorized</span>
              <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-zinc-700">V = View Only</span>
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-700">L = Limited</span>
              <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-white">T = Technical</span>
              <span className="rounded-md bg-zinc-50 px-2 py-0.5 text-zinc-400">— = Restricted</span>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-zinc-50/80">
                <TableHead>Module</TableHead>
                {MATRIX_COLS.map(col => (
                  <TableHead key={col} className="text-center">{col}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {MATRIX_ROWS.map(([moduleName, ...codes]) => (
                <TableRow key={moduleName} className="border-zinc-100">
                  <TableCell className="font-medium text-zinc-950">{moduleName}</TableCell>
                  {codes.map((code, idx) => (
                    <TableCell key={`${moduleName}-${MATRIX_COLS[idx]}`} className="text-center">
                      <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold', matrixBadgeClass(code))}>
                        {code}
                      </span>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
