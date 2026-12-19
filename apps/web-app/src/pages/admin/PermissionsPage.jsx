import React from 'react';
import { KeyRound, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { ROLE_META, ROLE_PERMISSIONS } from '@/app/permissions.js';
import { MATRIX_COLS, MATRIX_ROWS, PERMISSION_GROUPS } from '@/app/rbacCatalog.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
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

/**
 * Dedicated Permissions Management Page:
 * Select any role to grant/revoke granular View, Create, Edit, Verify, or Export permissions,
 * plus view the official 15-Module BUKTRAMCO Access Control Matrix.
 */
export default function PermissionsPage({ initialRoleKey = 'cooperative_admin' }) {
  const { currentUser, pushToast } = useApp();
  const canManagePerms = ['cooperative_admin', 'super_admin'].includes(currentUser?.role);

  const [liveRolePerms, setLiveRolePerms] = React.useState(ROLE_PERMISSIONS);
  const [customRoles, setCustomRoles] = React.useState([]);
  const [selectedRoleKey, setSelectedRoleKey] = React.useState(initialRoleKey || 'cooperative_admin');
  const [draftPerms, setDraftPerms] = React.useState([]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (initialRoleKey) setSelectedRoleKey(initialRoleKey);
  }, [initialRoleKey]);

  const loadRoles = React.useCallback(async () => {
    try {
      const res = await apiRequest('/api/v1/admin/roles');
      if (res?.rolePermissions) setLiveRolePerms(res.rolePermissions);
      if (Array.isArray(res?.customRoles)) setCustomRoles(res.customRoles);
    } catch {
      // Fall back to static defaults when offline
    }
  }, []);

  React.useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const EXCLUDED_ROLES = new Set(['super_admin', 'driver', 'passenger']);
  const allRoles = React.useMemo(
    () => [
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
    ],
    [liveRolePerms, customRoles],
  );

  const selectedRole = allRoles.find(r => r.key === selectedRoleKey) || allRoles[0];
  const isLocked = !canManagePerms || (selectedRole?.key === 'super_admin' && currentUser?.role !== 'super_admin');

  React.useEffect(() => {
    if (selectedRole) {
      setDraftPerms([...selectedRole.permissions]);
    }
  }, [selectedRole?.key, liveRolePerms, customRoles]);

  function togglePerm(permId) {
    if (isLocked) return;
    setDraftPerms(prev => (prev.includes(permId) ? prev.filter(p => p !== permId) : [...prev, permId]));
  }

  async function handleSave() {
    if (!selectedRole || isLocked) return;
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
    <div className="space-y-5">
      {/* Interactive Role -> Granular Permission Editor */}
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Left: Role Picker */}
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-zinc-100 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <KeyRound size={15} /> Select Role
            </CardTitle>
            <CardDescription className="text-xs">Choose a role to inspect or grant permissions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 p-2.5">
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
                    <span className={cn('font-mono text-[10px] font-semibold', active ? 'text-zinc-300' : 'text-zinc-400')}>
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
          </CardContent>
        </Card>

        {/* Right: Granular Permission Checkboxes */}
        <Card className="admin-surface-card">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-zinc-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-semibold text-zinc-950">
                  {selectedRole?.label} Permissions
                </CardTitle>
                <Badge variant="secondary" className="text-[11px] tabular-nums">
                  {draftPerms.length} granted
                </Badge>
              </div>
              <CardDescription className="mt-1 text-xs">
                {isLocked
                  ? 'Read-only — Super Admin permissions can only be modified by Super Admin.'
                  : 'Toggle granular View, Create, Edit, Verify, or Export permissions and save.'}
              </CardDescription>
            </div>
            {!isLocked && (
              <Button
                size="sm"
                disabled={saving}
                onClick={handleSave}
                className="h-9 gap-1.5 rounded-lg bg-zinc-950 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Save size={14} /> {saving ? 'Saving...' : 'Save Permissions'}
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            {PERMISSION_GROUPS.map(group => (
              <div key={group.module} className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {group.module}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.items.map(item => {
                    const checked = draftPerms.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors',
                          isLocked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
                          checked
                            ? 'border-zinc-950 bg-zinc-50 text-zinc-950'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isLocked}
                          onChange={() => togglePerm(item.id)}
                          className="h-3.5 w-3.5 accent-zinc-950"
                        />
                        <span className="flex-1 truncate font-medium">{item.label}</span>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                          {item.action}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Official 15-Module Access Control Matrix Reference */}
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-zinc-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-zinc-950">
            <ShieldCheck size={16} /> BUKTRAMCO 15-Module Access Matrix Reference
          </CardTitle>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-700">A = Authorized</span>
            <span className="rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-zinc-700">V = View Only</span>
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-700">L = Limited</span>
            <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-white">T = Technical</span>
            <span className="rounded-md bg-zinc-50 px-2 py-0.5 text-zinc-400">— = Restricted</span>
          </div>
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
        </CardContent>
      </Card>
    </div>
  );
}
