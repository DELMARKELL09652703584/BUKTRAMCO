import React from 'react';
import { ArrowRight, Building2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

/**
 * Reusable tenant status badge mapped to Pilot active / Setup sample states.
 */
export function OrganizationStatusBadge({ status }) {
  const variant = status === 'Pilot active' ? 'success' : status === 'Setup sample' ? 'warning' : 'outline';
  return <Badge variant={variant} className="text-[10px] font-bold">{status}</Badge>;
}

/**
 * Overview card listing registered cooperative tenants with direct Client Portal link.
 */
export default function OrganizationsCard({
  organizations,
  appSurface,
  onViewDirectory,
  onSwitchWorkspace,
}) {
  return (
    <Card className="super-admin-surface-card">
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[#edf3f0] pb-4">
        <div>
          <CardTitle>Organizations</CardTitle>
          <CardDescription>Global cooperative directory</CardDescription>
        </div>
        <Button size="sm" variant="ghost" onClick={onViewDirectory} className="text-xs font-bold">
          View directory <ArrowRight size={14} />
        </Button>
      </CardHeader>
      <CardContent className="divide-y divide-[#edf3f0] p-0">
        {organizations.map(org => (
          <div key={org.id} className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-[#f9fcfb]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7f4ed] text-[#184a3a]">
              <Building2 size={18} />
            </div>
            <div className="min-w-[180px] flex-1">
              <div className="text-sm font-extrabold text-[#12332c]">{org.name}</div>
              <div className="mt-0.5 text-[11px] font-medium text-[#6d8c83]">
                {org.id} · {org.region} · <strong className="text-[#184a3a]">{org.units} EV units</strong>
              </div>
            </div>
            <OrganizationStatusBadge status={org.status} />
            {org.id === 'ORG-001' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (appSurface === 'super-admin') {
                    const fallbackAdmin = typeof window !== 'undefined' && window.location.hostname.includes('super-admin')
                      ? window.location.origin.replace('super-admin', 'admin')
                      : 'http://localhost:5173';
                    const adminOrigin = (import.meta.env.VITE_ADMIN_URL || fallbackAdmin).trim().replace(/\/+$/, '');
                    window.open(`${adminOrigin}/admin`, '_blank', 'noopener');
                  } else {
                    onSwitchWorkspace('admin-client');
                  }
                }}
                className="h-8 gap-1.5 rounded-xl text-[11px] font-bold"
              >
                <span>Open client portal</span>
                <ExternalLink size={11} />
              </Button>
            ) : (
              <Badge variant="outline" className="text-[10px]">Sample tenant</Badge>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
