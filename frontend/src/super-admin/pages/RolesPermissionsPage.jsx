import React from 'react';
import { Check } from 'lucide-react';
import { ROLE_PERMISSIONS } from '@/app/permissions.js';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';

const PORTAL_SCOPES = [
  { id: 'super_admin', title: 'Technical / Super Admin', scope: 'All organizations & system architecture', permissions: ROLE_PERMISSIONS.super_admin },
  { id: 'management', title: 'Cooperative Management', scope: 'Assigned organization operations, fleet & audit', permissions: ROLE_PERMISSIONS.management },
  { id: 'dispatch', title: 'Dispatch Command', scope: 'Queue, hotline, EV Range Guard matching', permissions: ROLE_PERMISSIONS.dispatch },
  { id: 'finance', title: 'Finance & Oversight', scope: 'Cash/QR Ph verification, remittances & reports', permissions: ROLE_PERMISSIONS.finance },
  { id: 'driver', title: 'Driver Mobile App', scope: 'Assigned trips, street-hail, EV status & remittance', permissions: ROLE_PERMISSIONS.driver },
  { id: 'passenger', title: 'Passenger App', scope: 'Own bookings, tracking, payments & feedback', permissions: ROLE_PERMISSIONS.passenger },
];

/**
 * RBAC Role & Permission matrix inspecting every portal surface's enforced capabilities.
 */
export default function RolesPermissionsPage() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {PORTAL_SCOPES.map(portal => (
        <Card key={portal.id} className="super-admin-surface-card flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 border-b border-[#edf3f0] pb-3.5">
            <div>
              <CardTitle>{portal.title}</CardTitle>
              <CardDescription className="mt-0.5">{portal.scope}</CardDescription>
            </div>
            <Badge variant="secondary" className="shrink-0 text-[10px] font-extrabold tabular-nums">
              {portal.permissions.length} rules
            </Badge>
          </CardHeader>
          <CardContent className="pt-3.5">
            <ul className="space-y-1.5">
              {portal.permissions.map(p => (
                <li key={p} className="flex items-center gap-2 rounded-lg bg-[#f6faf8] px-3 py-1.5 text-[11px] font-semibold text-[#3f645b]">
                  <Check size={12} className="shrink-0 text-emerald-600" />
                  <span className="truncate font-mono text-[10.5px]">{p}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
