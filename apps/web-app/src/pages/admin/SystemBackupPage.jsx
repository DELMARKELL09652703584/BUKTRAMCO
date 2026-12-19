import React from 'react';
import { Copy, CreditCard, DatabaseBackup, Download, KeyRound, RefreshCw, Rocket, Server, ShieldCheck, Upload, Webhook } from 'lucide-react';
import { AdminSelect } from '@/components/admin/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { getEffectiveRole } from '@/app/permissions.js';
import { getApiBaseUrl } from '@/lib/api.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';

/**
 * System Settings, Database Backup & Recovery, Payment Gateway Configuration,
 * Software Subscription & Licensing, App Version Management, and Backend diagnostics.
 */
export default function SystemBackupPage() {
  const {
    currentUser, adminProfile, storageMode, wsConnected, wsStats, cacheStats, integrations, governance, licensing, fleet,
    appBuildId, updateAvailable, checkingUpdate, checkAppUpdate, applyAppUpdate,
    updateGovernance, updateLicensing, exportBackup, restoreBackup, pushToast,
  } = useApp();

  const isSuperAdmin = getEffectiveRole(currentUser, adminProfile) === 'super_admin';
  const [licenseDraft, setLicenseDraft] = React.useState(null);
  const baseLicense = licenseDraft || licensing || {
    planName: 'Enterprise Mobility OS',
    status: 'Active',
    licensedUnits: 10,
    billingCycle: 'Annual',
    licenseKey: 'BKM-ENT-2026-001',
    expiresAt: '2027-12-31',
  };
  const planName = baseLicense.planName || '';
  const licenseStatus = baseLicense.status || 'Active';
  const licensedUnits = String(baseLicense.licensedUnits ?? 10);
  const billingCycle = baseLicense.billingCycle || 'Annual';
  const licenseKey = baseLicense.licenseKey || '';
  const expiresAt = baseLicense.expiresAt || '';
  const patchLicense = patch => setLicenseDraft(prev => ({ ...(prev || licensing || baseLicense), ...patch }));
  const setPlanName = v => patchLicense({ planName: v });
  const setLicenseStatus = v => patchLicense({ status: v });
  const setLicensedUnits = v => patchLicense({ licensedUnits: v });
  const setBillingCycle = v => patchLicense({ billingCycle: v });
  const setLicenseKey = v => patchLicense({ licenseKey: v });
  const setExpiresAt = v => patchLicense({ expiresAt: v });

  function handleRestoreUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await restoreBackup(parsed);
      } catch {
        pushToast('Invalid backup JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  }

  async function handleSaveLicense(e) {
    e.preventDefault();
    const saved = await updateLicensing({
      planName,
      status: licenseStatus,
      licensedUnits: Number(licensedUnits || 10),
      billingCycle,
      licenseKey,
      expiresAt,
    });
    if (saved) setLicenseDraft(null);
  }

  const apiBase = getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '');
  const webhookUrl = `${apiBase}/api/payments/webhooks/gateway`;
  const healthPingUrl = `${apiBase}${integrations?.keepAlivePath || '/api/health'}`;

  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#f1f5f9] pb-4">
          <CardTitle className="flex items-center gap-2">
            <DatabaseBackup size={17} className="text-[#2563eb]" /> Database Backup &amp; Recovery
          </CardTitle>
          <CardDescription>Download a full SHA-256 verified JSON snapshot or restore saved cooperative records</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3 pt-4">
          <Button onClick={exportBackup} className="h-10 rounded-xl font-bold">
            <Download size={14} /> Download Verified Backup Snapshot
          </Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-4 text-sm font-bold text-[#2563eb] shadow-xs transition hover:bg-[#eff6ff]">
            <Upload size={14} /> Restore from Snapshot JSON
            <input type="file" accept="application/json" onChange={handleRestoreUpload} className="hidden" />
          </label>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#f1f5f9] pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <CreditCard size={17} className="text-[#2563eb]" /> Payment Gateway Configuration
              </CardTitle>
              <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                {governance.phase2Approved ? 'Active Gateway' : 'Pending Approval'}
              </Badge>
            </div>
            <CardDescription>Select PayMongo or Maya Checkout provider and manage signed webhook setup</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 pt-4 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
              <Label className="font-bold text-[#0b1f3a]">Gateway Provider</Label>
              <AdminSelect
                value={governance.phase2Provider}
                onChange={e => updateGovernance({ phase2Provider: e.target.value })}
                className="h-9"
              >
                <option value="none">None (Cash &amp; QR Ph Phase I)</option>
                <option value="paymongo">PayMongo Checkout</option>
                <option value="maya">Maya Checkout</option>
              </AdminSelect>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
              <div>
                <div className="font-extrabold text-[#0b1f3a]">Board Gateway Approval</div>
                <div className="text-[11.5px] text-[#64748b]">Enable automated Phase II webhook settlements</div>
              </div>
              <Switch
                checked={Boolean(governance.phase2Approved)}
                onCheckedChange={checked => updateGovernance({ phase2Approved: checked })}
              />
            </div>
            <div className="space-y-2 rounded-xl border border-[#e2e8f0] bg-white p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#2563eb]">
                <span className="inline-flex items-center gap-1.5">
                  <Webhook size={13} />
                  Signed Webhook Endpoint (<code>x-webhook-signature</code>)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(webhookUrl);
                    pushToast('Copied gateway webhook URL.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#eff6ff] px-2.5 py-1 text-[11px] font-bold text-[#2563eb] hover:bg-[#e2e8f0] cursor-pointer"
                >
                  <Copy size={11} /> Copy URL
                </button>
              </div>
              <code className="block break-all rounded-lg bg-[#f8fafc] px-3 py-2 text-[11px] font-bold text-[#0b1f3a]">
                {webhookUrl}
              </code>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant={integrations?.paymongoWebhookConfigured ? 'success' : 'outline'}>
                  PayMongo Secret: {integrations?.paymongoWebhookConfigured ? 'Configured' : 'Set PAYMONGO_WEBHOOK_SECRET in Render'}
                </Badge>
                <Badge variant={integrations?.mayaWebhookConfigured ? 'success' : 'outline'}>
                  Maya Secret: {integrations?.mayaWebhookConfigured ? 'Configured' : 'Set MAYA_WEBHOOK_SECRET in Render'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader className="border-b border-[#f1f5f9] pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <KeyRound size={17} className="text-[#2563eb]" /> Software Subscription &amp; Licensing
              </CardTitle>
              <Badge variant={licenseStatus === 'Active' ? 'success' : 'warning'}>{licenseStatus}</Badge>
            </div>
            <CardDescription>
              {isSuperAdmin
                ? 'Manage BUKTRAMCO Mobility OS subscription plan, fleet seat quota, and renewal date.'
                : 'View active cooperative platform subscription and licensed fleet seat allocation.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSaveLicense} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-[11px] font-bold">Subscription Plan</Label>
                  <Input value={planName} onChange={e => setPlanName(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9.5 text-xs" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold">License Status</Label>
                  <AdminSelect value={licenseStatus} onChange={e => setLicenseStatus(e.target.value)} disabled={!isSuperAdmin} className="mt-1 w-full">
                    <option value="Active">Active</option>
                    <option value="Trial">Evaluation</option>
                    <option value="Suspended">Suspended</option>
                  </AdminSelect>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-[11px] font-bold">Unit Quota</Label>
                  <Input type="number" min="1" value={licensedUnits} onChange={e => setLicensedUnits(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9.5 text-xs font-bold tabular-nums" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Billing Cycle</Label>
                  <AdminSelect value={billingCycle} onChange={e => setBillingCycle(e.target.value)} disabled={!isSuperAdmin} className="mt-1 w-full">
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                    <option value="Perpetual">Perpetual</option>
                  </AdminSelect>
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Renewal / Expiry</Label>
                  <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9.5 text-xs" />
                </div>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-2.5 pt-1">
                <div className="min-w-[200px] flex-1">
                  <Label className="text-[11px] font-bold">License Key ({fleet?.length || 0} / {licensedUnits} EV units active)</Label>
                  <Input value={licenseKey} onChange={e => setLicenseKey(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9.5 font-mono text-xs" />
                </div>
                {isSuperAdmin && (
                  <Button type="submit" size="sm" className="h-9.5 shrink-0 rounded-xl font-bold">
                    <ShieldCheck size={13} className="mr-1" /> Save License
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* App Version & Release Management */}
      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#f1f5f9] pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Rocket size={17} className="text-[#2563eb]" /> App Version &amp; Release Management
            </CardTitle>
            <CardDescription>Verify active frontend build release and check for newly deployed portal or PWA updates</CardDescription>
          </div>
          <Badge variant={updateAvailable ? 'warning' : 'success'} className="font-bold">
            {updateAvailable ? 'New Build Available' : 'Latest Build Active'}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-3 flex-1 min-w-[260px]">
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
              <div className="font-bold text-[#64748b]">Current Portal Build ID</div>
              <div className="mt-1 font-mono text-[13px] font-extrabold text-[#0b1f3a]">{appBuildId}</div>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
              <div className="font-bold text-[#64748b]">API Server Base</div>
              <div className="mt-1 truncate font-mono text-[12px] font-bold text-[#2563eb]" title={apiBase}>{apiBase}</div>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
              <div className="font-bold text-[#64748b]">Mobile PWA Sync</div>
              <div className="mt-1 text-[12.5px] font-semibold text-[#2563eb]">Automatic SW + Build Check</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={checkingUpdate}
              onClick={checkAppUpdate}
              className="h-9.5 gap-1.5 rounded-xl border-[#e2e8f0] font-bold text-[#2563eb]"
            >
              <RefreshCw size={13} className={checkingUpdate ? 'animate-spin' : ''} />
              {checkingUpdate ? 'Checking...' : 'Check Release'}
            </Button>
            {updateAvailable && (
              <Button type="button" size="sm" onClick={applyAppUpdate} className="h-9.5 rounded-xl font-bold">
                Reload Latest Release
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="admin-surface-card">
        <CardHeader className="border-b border-[#f1f5f9] pb-4">
          <CardTitle className="flex items-center gap-2">
            <Server size={17} className="text-[#2563eb]" /> Central Backend Infrastructure Status
          </CardTitle>
          <CardDescription>Live connection diagnostics for database, real-time sockets, telemetry cache, and mapping</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3.5 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="font-bold text-[#0b1f3a]">Database &amp; Storage</div>
            <div className="mt-1 text-[12.5px] font-semibold text-[#2563eb]">{storageMode === 'supabase' ? 'Supabase PostgreSQL Live' : 'Local Store'}</div>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="font-bold text-[#0b1f3a]">Realtime WebSockets</div>
            <div className="mt-1 text-[12.5px] font-semibold text-[#2563eb]">{wsConnected ? `Connected (${wsStats.connectedClients} clients)` : 'Connecting...'}</div>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="font-bold text-[#0b1f3a]">Telemetry Cache</div>
            <div className="mt-1 text-[12.5px] font-semibold text-[#2563eb]">{cacheStats.mode} ({cacheStats.activeKeys} cached keys)</div>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="font-bold text-[#0b1f3a]">Email OTP &amp; Password Recovery</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant={integrations?.emailOtpConfigured ? 'success' : 'outline'}>
                {integrations?.emailOtpConfigured ? 'Resend Email Active' : 'Admin-Assisted Fallback'}
              </Badge>
              <span className="text-[11px] text-[#64748b]">Env: RESEND_API_KEY</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="font-bold text-[#0b1f3a]">SMS OTP Gateway</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant={integrations?.smsOtpConfigured ? 'success' : 'outline'}>
                {integrations?.smsOtpConfigured ? 'Semaphore SMS Active' : 'Optional (Direct Signup)'}
              </Badge>
              <span className="text-[11px] text-[#64748b]">Env: SEMAPHORE_API_KEY</span>
            </div>
          </div>
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-[#0b1f3a]">Render Keep-Alive Health</div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(healthPingUrl);
                  pushToast('Copied /api/health keep-alive URL.');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#eff6ff] px-2 py-0.5 text-[10.5px] font-bold text-[#2563eb] hover:bg-[#e2e8f0] cursor-pointer"
              >
                <Copy size={10} /> Copy Ping
              </button>
            </div>
            <div className="mt-1 truncate font-mono text-[11px] font-bold text-[#2563eb]" title={healthPingUrl}>{healthPingUrl}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
