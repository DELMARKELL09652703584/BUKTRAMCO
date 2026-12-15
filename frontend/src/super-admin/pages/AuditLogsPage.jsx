import React from 'react';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

/**
 * Full immutable platform audit trail showing timestamped REST mutations.
 */
export default function AuditLogsPage({ auditLogs }) {
  return (
    <Card className="super-admin-surface-card">
      <CardHeader>
        <CardTitle>Platform audit trail</CardTitle>
        <CardDescription>Immutable actions logged by backend REST endpoints</CardDescription>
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
            {auditLogs.map(log => (
              <TableRow key={log.id}>
                <TableCell className="text-xs whitespace-nowrap tabular-nums">{new Date(log.createdAt).toLocaleString('en-PH')}</TableCell>
                <TableCell className="text-xs font-bold text-[#12332c]">{log.actorName} <span className="font-medium text-[#6d8c83]">({log.actorRole})</span></TableCell>
                <TableCell><Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge></TableCell>
                <TableCell className="font-mono text-xs font-bold text-[#184a3a]">{log.entityId || log.entityType}</TableCell>
                <TableCell className="max-w-[280px] truncate text-[11px] text-[#607f76]">{JSON.stringify(log.details)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
