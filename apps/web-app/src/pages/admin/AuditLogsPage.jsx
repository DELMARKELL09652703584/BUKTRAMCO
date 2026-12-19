import React from 'react';
import { Activity, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/components/admin/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole, hasPermission } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

const PAGE_SIZE = 10;

function formatAuditDetails(details) {
  if (!details || typeof details !== 'object') return String(details || '—');
  const entries = Object.entries(details).filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!entries.length) return '—';
  return entries.map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ');
}

/**
 * Searchable platform audit trail with category filtering, compact pagination,
 * and admin clear-logs maintenance action.
 */
export default function AuditLogsPage({ auditLogs = [] }) {
  const { currentUser, adminProfile, clearAuditLogs } = useApp();
  const effectiveRole = getEffectiveRole(currentUser, adminProfile);
  const canClearLogs = hasPermission(effectiveRole, 'system.config.manage');

  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const [clearOpen, setClearOpen] = React.useState(false);

  const filtered = auditLogs.filter(log => {
    const matchCategory = category === 'all' || String(log.action || '').startsWith(`${category}.`);
    const matchText = `${log.actorName} ${log.actorRole} ${log.action} ${log.entityId || log.entityType} ${JSON.stringify(log.details || {})}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchCategory && matchText;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleConfirmClear() {
    const ok = await clearAuditLogs();
    if (ok) {
      setPage(1);
      setClearOpen(false);
    }
  }

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <Activity size={17} />
          </div>
          <div>
            <CardTitle className="text-[#0b1f3a]">Platform Audit Trail ({filtered.length})</CardTitle>
            <CardDescription>Searchable record of logins, account updates, dispatch assignments, trips, and payment actions.</CardDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <AdminSearchInput
            value={query}
            onChange={v => { setQuery(v); setPage(1); }}
            placeholder="Search actor, action, or ID..."
          />
          <AdminSelect
            aria-label="Filter by audit category"
            value={category}
            onChange={e => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="all">All events</option>
            <option value="auth">Logins &amp; Security</option>
            <option value="booking">Bookings &amp; Trips</option>
            <option value="driver">Drivers</option>
            <option value="fleet">Vehicles &amp; Fleet</option>
            <option value="payment">Payments &amp; Ledger</option>
            <option value="user">Staff Accounts</option>
          </AdminSelect>
          {canClearLogs && auditLogs.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setClearOpen(true)}
              className="h-9.5 gap-1.5 rounded-xl border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 size={13} />
              Clear Logs
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {pagedLogs.length ? (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Performed By</TableHead>
                  <TableHead>Event Action</TableHead>
                  <TableHead>Target Record</TableHead>
                  <TableHead>Summary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedLogs.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs whitespace-nowrap text-slate-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-bold text-[#0b1f3a]">{log.actorName}</span>{' '}
                      <span className="font-medium text-slate-500">({String(log.actorRole || '').replace(/_/g, ' ')})</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="rounded-lg border-slate-200 bg-slate-50 font-mono text-[10.5px] font-bold text-[#2563eb]">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-bold text-[#0b1f3a]">
                      {log.entityId || log.entityType}
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate text-xs text-slate-500" title={formatAuditDetails(log.details)}>
                      {formatAuditDetails(log.details)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} events
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="h-8 gap-1 rounded-lg border-slate-200 px-2.5 text-xs font-semibold text-[#0b1f3a]"
                  >
                    <ChevronLeft size={13} /> Prev
                  </Button>
                  <span className="px-2 text-xs font-bold text-[#0b1f3a] tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="h-8 gap-1 rounded-lg border-slate-200 px-2.5 text-xs font-semibold text-[#0b1f3a]"
                  >
                    Next <ChevronRight size={13} />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <AdminEmptyState
            icon={Activity}
            title={auditLogs.length ? 'No matching audit events' : 'Audit trail is clean'}
            description={auditLogs.length ? 'Clear the search filter or select All events.' : 'New logins, dispatch assignments, bookings, and admin changes will appear here.'}
            actionLabel={auditLogs.length ? 'Reset filters' : undefined}
            onAction={auditLogs.length ? () => { setQuery(''); setCategory('all'); setPage(1); } : undefined}
          />
        )}
      </CardContent>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#0b1f3a]">Clear Audit Trail Logs</DialogTitle>
            <DialogDescription>
              Remove all {auditLogs.length} recorded events from the Platform Audit Trail? New actions will continue logging automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setClearOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={handleConfirmClear}>Clear Logs</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
