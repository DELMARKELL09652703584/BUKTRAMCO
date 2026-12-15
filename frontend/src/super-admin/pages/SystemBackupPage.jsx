import React from 'react';
import { DatabaseBackup, Download, Upload } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Switch } from '@/components/ui/switch.jsx';

/**
 * Super Admin System Settings, Central Backend telemetry diagnostics,
 * and verified JSON Backup & Recovery console.
 */
export default function SystemBackupPage() {
  const {
    storageMode, wsConnected, wsStats, cacheStats, governance, updateGovernance, exportBackup, restoreBackup, pushToast,
  } = useApp();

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

  return (
    <div className="space-y-5">
      <Card className="super-admin-surface-card">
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

      <Card className="super-admin-surface-card">
        <CardHeader>
          <CardTitle>Central Backend Infrastructure Status</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Database &amp; PostGIS</div>
            <div className="mt-1 font-medium text-[#607f76]">{storageMode === 'supabase' ? 'Supabase PostgreSQL + PostGIS' : 'Local Store (PostGIS SQL ready)'}</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">WebSockets (/ws)</div>
            <div className="mt-1 font-medium text-[#607f76]">{wsConnected ? `Connected (${wsStats.connectedClients} clients)` : 'Connecting...'}</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Redis Telemetry Cache</div>
            <div className="mt-1 font-medium text-[#607f76]">{cacheStats.mode} ({cacheStats.activeKeys} cached keys)</div>
          </div>
          <div className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3.5">
            <div className="font-extrabold text-[#12332c]">Maps &amp; Notifications</div>
            <div className="mt-1 font-medium text-[#607f76]">Bukidnon Corridor + OSRM/FCM hooks</div>
          </div>
        </CardContent>
      </Card>

      <Card className="super-admin-surface-card">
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
