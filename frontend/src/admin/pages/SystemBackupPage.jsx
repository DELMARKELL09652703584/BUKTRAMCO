import React from 'react';
import { Copy, CreditCard, DatabaseBackup, Download, KeyRound, ShieldCheck, Upload, Webhook } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { getApiBaseUrl } from '@/lib/api.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Switch } from '@/components/ui/switch.jsx';

/**
 * System Settings, Database Backup & Recovery, Payment Gateway Configuration,
 * Software Subscription & Licensing, and Central Backend telemetry diagnostics.
 */
export default function SystemBackupPage() {
  const {
    currentUser, storageMode, wsConnected, wsStats, cacheStats, governance, licensing, fleet,
    updateGovernance, updateLicensing, exportBackup, restoreBackup, pushToast,
  } = useApp();

  const isSuperAdmin = currentUser?.role === 'super_admin';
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

  const webhookUrl = `${getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '')}/api/payments/webhooks/gateway`;

  return (
    <div className="space-y-5">
      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><DatabaseBackup size={18} className="text-[#184a3a]" /> Database Backup &amp; Recovery (Central Backend)</CardTitle>
          <CardDescription>Export full SHA-256 verified JSON state snapshot or restore from a previous backup</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button onClick={exportBackup}><Download size={14} /> Download Verified Backup Snapshot</Button>
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-input bg-white px-4 text-sm font-semibold text-[#184a3a] shadow-sm transition hover:bg-secondary">
            <Upload size={14} /> Restore from Snapshot JSON
            <input type="file" accept="application/json" onChange={handleRestoreUpload} className="hidden" />
          </label>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="admin-surface-card">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2"><CreditCard size={18} className="text-[#184a3a]" /> Payment Gateway Configuration</CardTitle>
              <Badge variant={governance.phase2Approved ? 'success' : 'outline'}>
                {governance.phase2Approved ? 'Active Gateway' : 'Pending Approval'}
              </Badge>
            </div>
            <CardDescription>Configure PayMongo / Maya Checkout provider and signed webhook integration (`SA` &amp; `CA` technical setup)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
              <Label>Gateway Provider</Label>
              <select
                value={governance.phase2Provider}
                onChange={e => updateGovernance({ phase2Provider: e.target.value })}
                className="rounded-lg border border-input bg-white px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="none">None (Cash &amp; QR Ph Phase I)</option>
                <option value="paymongo">PayMongo Checkout</option>
                <option value="maya">Maya Checkout</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3">
              <div>
                <div className="font-extrabold text-[#12332c]">Cooperative Board Gateway Approval</div>
                <div className="text-[11px] text-[#607f76]">Enable Phase II automated webhook settlements</div>
              </div>
              <Switch
                checked={Boolean(governance.phase2Approved)}
                onCheckedChange={checked => updateGovernance({ phase2Approved: checked })}
              />
            </div>
            <div className="space-y-1.5 rounded-xl border border-[#dfeae5] bg-white p-3">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#144736]">
                <span className="inline-flex items-center gap-1.5">
                  <Webhook size={13} />
                  Signed Webhook Endpoint (`x-webhook-signature`)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(webhookUrl);
                    pushToast('Copied gateway webhook URL.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#eff8f3] px-2 py-0.5 text-[10px] font-bold text-[#184a3a] hover:bg-[#dfeee7] cursor-pointer"
                >
                  <Copy size={11} /> Copy URL
                </button>
              </div>
              <code className="block break-all rounded-lg bg-[#f4f8f6] px-2.5 py-1.5 text-[10.5px] font-bold text-[#12332c]">
                {webhookUrl}
              </code>
            </div>
          </CardContent>
        </Card>

        <Card className="admin-surface-card">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2"><KeyRound size={18} className="text-[#184a3a]" /> Software Subscription &amp; Licensing</CardTitle>
              <Badge variant={licenseStatus === 'Active' ? 'success' : 'warning'}>{licenseStatus}</Badge>
            </div>
            <CardDescription>
              {isSuperAdmin
                ? 'Manage client BUKTRAMCO Mobility OS subscription plan, active EV capacity quota, and license validity.'
                : 'View active cooperative platform license details and fleet unit seat allocation.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveLicense} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label className="text-[11px] font-bold">Subscription Plan</Label>
                  <Input value={planName} onChange={e => setPlanName(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 text-xs" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold">License Status</Label>
                  <select value={licenseStatus} onChange={e => setLicenseStatus(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold disabled:opacity-65">
                    <option value="Active">Active</option>
                    <option value="Trial">Evaluation</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <Label className="text-[11px] font-bold">Unit Quota</Label>
                  <Input type="number" min="1" value={licensedUnits} onChange={e => setLicensedUnits(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 text-xs font-bold tabular-nums" />
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Billing Cycle</Label>
                  <select value={billingCycle} onChange={e => setBillingCycle(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2 text-xs font-bold disabled:opacity-65">
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                    <option value="Perpetual">Perpetual</option>
                  </select>
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Renewal / Expiry</Label>
                  <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 text-xs" />
                </div>
              </div>
              <div className="flex items-end justify-between gap-2 pt-1">
                <div className="flex-1">
                  <Label className="text-[11px] font-bold">License Key ({fleet?.length || 0} / {licensedUnits} EV units active)</Label>
                  <Input value={licenseKey} onChange={e => setLicenseKey(e.target.value)} disabled={!isSuperAdmin} className="mt-1 h-9 font-mono text-xs" />
                </div>
                {isSuperAdmin && (
                  <Button type="submit" size="sm" className="h-9 rounded-xl font-bold">
                    <ShieldCheck size={13} className="mr-1" /> Save License
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle>Central Backend Infrastructure Status</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Database &amp; PostGIS</div>
            <div className="mt-1 font-medium text-[#607f76]">{storageMode === 'supabase' ? 'Supabase PostgreSQL Live' : 'Local Store'}</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">WebSockets (/ws)</div>
            <div className="mt-1 font-medium text-[#607f76]">{wsConnected ? `Connected (${wsStats.connectedClients} clients)` : 'Connecting...'}</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Telemetry Cache</div>
            <div className="mt-1 font-medium text-[#607f76]">{cacheStats.mode} ({cacheStats.activeKeys} cached keys)</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Maps &amp; Alerts</div>
            <div className="mt-1 font-medium text-[#607f76]">OpenStreetMap + Leaflet + WS Audio</div>
          </div>
        </CardContent>
      </Card>

      <Card className="admin-surface-card">
        <CardHeader>
          <CardTitle>System Governance Settings</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs md:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div>
              <div className="font-extrabold text-[#12332c]">LTFRB Region X Confirmed</div>
              <div className="text-[#607f76]">Regulatory operating authority validated</div>
            </div>
            <Switch checked={Boolean(governance.ltfrbRegionXConfirmed)} onCheckedChange={c => updateGovernance({ ltfrbRegionXConfirmed: c })} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div>
              <div className="font-extrabold text-[#12332c]">Manual Dispatch Fallback</div>
              <div className="text-[#607f76]">Allow documented offline/radio assignment overrides</div>
            </div>
            <Switch checked={Boolean(governance.manualDispatchFallback)} onCheckedChange={c => updateGovernance({ manualDispatchFallback: c })} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
