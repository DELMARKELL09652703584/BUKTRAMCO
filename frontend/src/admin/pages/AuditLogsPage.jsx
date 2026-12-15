import React from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

/**
 * Full immutable platform audit trail with actor & action search.
 */
export default function AuditLogsPage({ auditLogs }) {
  const [query, setQuery] = React.useState('');

  const filtered = auditLogs.filter(log =>
    `${log.actorName} ${log.actorRole} ${log.action} ${log.entityId || log.entityType}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <Card className="admin-surface-card">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Platform audit trail</CardTitle>
          <CardDescription>Timestamped actions logged across logins, drivers, dispatch, trips, and payments</CardDescription>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filter by actor or action..."
            className="h-9 w-56 pl-8 text-xs"
          />
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length ? filtered.map(log => (
              <TableRow key={log.id}>
                <TableCell className="text-xs whitespace-nowrap tabular-nums">{new Date(log.createdAt).toLocaleString('en-PH')}</TableCell>
                <TableCell className="text-xs font-bold text-[#12332c]">{log.actorName} <span className="font-medium text-[#6d8c83]">({log.actorRole})</span></TableCell>
                <TableCell><Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge></TableCell>
                <TableCell className="font-mono text-xs font-bold text-[#184a3a]">{log.entityId || log.entityType}</TableCell>
                <TableCell className="max-w-[280px] truncate text-[11px] text-[#607f76]">{JSON.stringify(log.details)}</TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-xs font-medium text-[#6d8c83]">
                  No audit records match &ldquo;{query}&rdquo;.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
