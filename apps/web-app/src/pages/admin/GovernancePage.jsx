import React from 'react';
import { Activity, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import AnnouncementsCard from '@/components/admin/AnnouncementsCard.jsx';
import { useApp } from '@/app/context.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Switch } from '@/components/ui/switch.jsx';

/**
 * Cooperative Notices, LTFRB Region X / RA 10173 compliance controls,
 * rollout readiness stages, and quick jump to full Audit Trail.
 */
export default function GovernancePage({ onOpenAudit }) {
  const { governance, auditLogs, updateGovernance } = useApp();

  return (
    <div className="space-y-5">
      <AnnouncementsCard />

      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#f1f5f9] pb-4">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-[#2c63ea]" /> Regulatory &amp; Continuity Controls
          </CardTitle>
          <CardDescription>Cooperative operating approvals, offline resilience, and Data Privacy Act settings</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-xs">
            <div>
              <div className="text-[13.5px] font-bold text-[#0b1f3a]">Regulatory Validation (LTFRB Region X)</div>
              <p className="mt-1 leading-relaxed text-[#64748b]">
                Tracks whether cooperative units, calibrated meters, and Region X route permits are validated.
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3">
              <span className="font-bold text-[#2c63ea]">LTFRB Region X Authority Confirmed</span>
              <Switch checked={Boolean(governance.ltfrbRegionXConfirmed)} onCheckedChange={c => updateGovernance({ ltfrbRegionXConfirmed: c })} />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-xs">
            <div>
              <div className="text-[13.5px] font-bold text-[#0b1f3a]">Continuity &amp; Data Privacy (RA 10173)</div>
              <p className="mt-1 leading-relaxed text-[#64748b]">
                Phone numbers are masked automatically across portals. DPO Contact: <strong className="text-[#2c63ea]">{governance.ra10173DpoContact}</strong>
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3">
              <span className="font-bold text-[#2c63ea]">Manual Dispatch Fallback Enabled</span>
              <Switch checked={Boolean(governance.manualDispatchFallback)} onCheckedChange={c => updateGovernance({ manualDispatchFallback: c })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#f1f5f9] pb-4">
            <CardTitle>Operations &amp; Fleet Rollout Stages</CardTitle>
            <CardDescription>Standard cooperative deployment milestones across Bukidnon</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 pt-4 sm:grid-cols-5">
            {[
              ['STAGE 01', 'Fleet Setup', 'EVs & permits'],
              ['STAGE 02', 'Onboarding', 'Drivers & logins'],
              ['STAGE 03', 'Corridor Live', 'Valencia ↔ Malaybalay'],
              ['STAGE 04', 'Audit & Review', 'SLAs & ledger'],
              ['STAGE 05', 'Expansion', 'Additional routes'],
            ].map(([wk, title, sub]) => (
              <div key={title} className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 text-center">
                <div className="text-[10px] font-extrabold text-[#2c63ea]">{wk}</div>
                <div className="mt-1 text-xs font-extrabold text-[#0b1f3a]">{title}</div>
                <div className="mt-0.5 text-[10.5px] text-[#64748b]">{sub}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#f1f5f9] pb-4">
            <div>
              <CardTitle>Cooperative Readiness Checklist</CardTitle>
              <CardDescription>Daily compliance and operational verification steps</CardDescription>
            </div>
            {onOpenAudit && (
              <Button type="button" size="sm" variant="outline" onClick={onOpenAudit} className="h-8 gap-1 rounded-xl border-[#e2e8f0] text-xs font-bold text-[#2c63ea]">
                <Activity size={12} /> Audit Trail ({auditLogs?.length || 0}) <ArrowRight size={11} />
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4 text-xs font-semibold text-[#475569]">
            {[
              '01 Assign designated Operations Manager for fare & dispatch oversight',
              '02 Validate LTFRB Region X franchises and unit calibration records',
              '03 Provision verified operator, dispatcher, and driver login accounts',
              '04 Audit daily Cash & QR Ph remittances before route expansion',
            ].map(item => (
              <div key={item} className="flex items-start gap-2.5 rounded-xl bg-[#f8fafc] px-3.5 py-2.5">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Alert className="rounded-2xl border-[#e2e8f0] bg-white">
        <AlertDescription className="text-xs text-[#475569]">
          Compliance toggles track internal cooperative governance readiness; official LTFRB Region X permits and board MOAs must still be retained on file.
        </AlertDescription>
      </Alert>
    </div>
  );
}
