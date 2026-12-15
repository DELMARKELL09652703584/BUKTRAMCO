import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import AnnouncementsCard from '@/admin/components/AnnouncementsCard.jsx';
import { useApp } from '@/app/context.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';

/**
 * Cooperative Governance, LTFRB Region X / RA 10173 compliance switches,
 * controlled production roadmap, board action items, and immutable audit log.
 */
export default function GovernancePage() {
  const { governance, auditLogs, updateGovernance } = useApp();
  return (
    <div className="space-y-5">
      <AnnouncementsCard />
      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#184a3a]" /> Governance, Compliance &amp; Continuity</CardTitle>
          <CardDescription>Operational controls built into the cooperative architecture</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-4 text-xs">
            <div className="font-extrabold text-[#12332c]">Regulatory validation (LTFRB Region X)</div>
            <p className="text-[#607f76]">Authorized vehicles, meter fares, applicable discounts and LTFRB Region X confirmation.</p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-bold text-[#144736]">LTFRB Region X authority confirmed</span>
              <Switch checked={Boolean(governance.ltfrbRegionXConfirmed)} onCheckedChange={c => updateGovernance({ ltfrbRegionXConfirmed: c })} />
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-4 text-xs">
            <div className="font-extrabold text-[#12332c]">Connectivity resilience &amp; Privacy (RA 10173)</div>
            <p className="text-[#607f76]">Offline buffering/sync enabled. Masked contact projection active. DPO: {governance.ra10173DpoContact}</p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-bold text-[#144736]">Manual dispatch fallback enabled</span>
              <Switch checked={Boolean(governance.manualDispatchFallback)} onCheckedChange={c => updateGovernance({ manualDispatchFallback: c })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader>
            <CardTitle>Operations &amp; Fleet Rollout Phases</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-5">
            {[
              ['STAGE 01', 'Fleet Setup', 'EVs & permits'],
              ['STAGE 02', 'Onboarding', 'Drivers & logins'],
              ['STAGE 03', 'Corridor Live', 'Valencia ↔ Malaybalay'],
              ['STAGE 04', 'Audit & Review', 'SLAs & ledger'],
              ['STAGE 05', 'Expansion', 'Additional routes'],
            ].map(([wk, title, sub]) => (
              <div key={title} className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 text-center">
                <div className="text-[9.5px] font-extrabold text-[#184a3a]">{wk}</div>
                <div className="mt-1 text-xs font-extrabold text-[#12332c]">{title}</div>
                <div className="mt-0.5 text-[10px] text-[#6d8c83]">{sub}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader>
            <CardTitle>Cooperative Operations Checklist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs font-medium text-[#2c5449]">
            {[
              '01 Assign designated Transport Manager for fare & dispatch approvals',
              '02 Validate LTFRB Region X franchises and unit calibration records',
              '03 Provision verified operator, dispatcher, and driver login accounts',
              '04 Audit daily Cash & QR Ph remittances before expansion',
            ].map(item => (
              <div key={item} className="flex items-start gap-2 rounded-xl bg-[#f7fbf9] px-3 py-2.5">
                <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle>Recent System Governance Audit Trail</CardTitle>
          <CardDescription>Server-recorded actions across auth, dispatch Range Guard, trips, payments, and governance</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.slice(0, 15).map(log => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs whitespace-nowrap tabular-nums">{new Date(log.createdAt).toLocaleTimeString('en-PH')}</TableCell>
                  <TableCell className="text-xs font-bold text-[#12332c]">{log.actorName} <span className="font-medium text-[#6d8c83]">({log.actorRole})</span></TableCell>
                  <TableCell><Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge></TableCell>
                  <TableCell className="font-mono text-xs font-bold text-[#184a3a]">{log.entityId || log.entityType}</TableCell>
                  <TableCell className="max-w-[260px] truncate text-[11px] text-[#607f76]">{JSON.stringify(log.details)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Alert className="rounded-2xl">
        <AlertDescription className="text-xs">
          Board authorization items and regulatory validations shown here track cooperative governance readiness; they do not substitute for signed MOA or LTFRB Region X approval.
        </AlertDescription>
      </Alert>
    </div>
  );
}
