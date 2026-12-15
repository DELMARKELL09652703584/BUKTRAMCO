import React from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Super Admin summary card highlighting the live frontend, backend REST/WS,
 * and PostgreSQL / PostGIS persistence stack.
 */
export default function BackendStackCard({ storageMode, onOpenSettings }) {
  return (
    <Card className="super-admin-surface-card super-admin-stack-card flex flex-col justify-between">
      <CardHeader>
        <CardTitle>Central Backend Stack</CardTitle>
        <CardDescription>Node.js, REST, WebSockets, Supabase &amp; PostGIS</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5 text-xs">
        <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Frontend Portals</div>
          <div className="mt-0.5 font-bold text-[#14352e]">React + JavaScript + Tailwind CSS + shadcn/ui</div>
        </div>
        <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Central API &amp; Realtime</div>
          <div className="mt-0.5 font-bold text-[#14352e]">Node.js + Express REST + WebSockets (<code>/ws</code>) + RBAC</div>
        </div>
        <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Database Engine</div>
          <div className="mt-0.5 font-bold text-[#14352e]">
            {storageMode === 'supabase' ? 'Supabase PostgreSQL + PostGIS' : 'Local Store + PostGIS SQL migrations ready'}
          </div>
        </div>
        <Button size="sm" onClick={onOpenSettings} className="mt-2 h-9.5 w-full rounded-xl text-xs font-bold">
          <Settings size={13} /> Open System Settings &amp; Backup
        </Button>
      </CardContent>
    </Card>
  );
}
