import React from 'react';
import { Activity } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

function formatAuditDetails(details) {
  if (!details || typeof details !== 'object') return String(details || '—');
  const entries = Object.entries(details).filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!entries.length) return '—';
  return entries.map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`).join(' · ');
}

/**
 * Full immutable platform audit trail with actor/action search and category filter.
 */
export default function AuditLogsPage({ auditLogs = [] }) {
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('all');

  const filtered = auditLogs.filter(log => {
    const matchCategory = category === 'all' || String(log.action || '').startsWith(`${category}.`);
    const matchText = `${log.actorName} ${log.actorRole} ${log.action} ${log.entityId || log.entityType} ${JSON.stringify(log.details || {})}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchCategory && matchText;
  });

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity size={17} className="text-[#184a3a]" /> Platform Audit Trail ({filtered.length})
          </CardTitle>
          <CardDescription>Searchable record of logins, account updates, dispatch assignments, trips, and payment actions.</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <AdminSearchInput value={query} onChange={setQuery} placeholder="Search actor, action, or ID..." />
          <AdminSelect aria-label="Filter by audit category" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="all">All events</option>
            <option value="auth">Logins &amp; Security</option>
            <option value="booking">Bookings &amp; Trips</option>
            <option value="driver">Drivers</option>
            <option value="fleet">Vehicles &amp; Fleet</option>
            <option value="payment">Payments &amp; Ledger</option>
            <option value="user">Staff Accounts</option>
          </AdminSelect>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {filtered.length ? (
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
              {filtered.map(log => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs whitespace-nowrap text-[#55746c] tabular-nums">
                    {new Date(log.createdAt).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </TableCell>
                  <TableCell className="text-xs">
                    <span className="font-bold text-[#102924]">{log.actorName}</span>{' '}
                    <span className="font-medium text-[#607f76]">({String(log.actorRole || '').replace(/_/g, ' ')})</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="rounded-lg bg-[#f6faf8] font-mono text-[10.5px] font-bold text-[#184a3a]">
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-extrabold text-[#144736]">
                    {log.entityId || log.entityType}
                  </TableCell>
                  <TableCell className="max-w-[300px] truncate text-xs text-[#4d6e65]" title={formatAuditDetails(log.details)}>
                    {formatAuditDetails(log.details)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <AdminEmptyState
            icon={Activity}
            title="No matching audit events"
            description="Clear the search filter or select All events."
            actionLabel="Reset filters"
            onAction={() => { setQuery(''); setCategory('all'); }}
          />
        )}
      </CardContent>
    </Card>
  );
}
