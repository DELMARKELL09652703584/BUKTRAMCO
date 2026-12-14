import { useMemo, useState } from 'react';
import {
  Activity, ArrowRight, BatteryCharging, Building2, CalendarClock, CarFront, Check, Database,
  ExternalLink, FileBarChart2, LayoutDashboard, MapPin, Plus, Radio, Search, Settings, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/app/context.jsx';
import { ROLE_PERMISSIONS, hasPermission } from '@/app/permissions.js';
import PortalShell from '@/components/portal/PortalShell.jsx';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import {
  BackupAndSystemView, BookingsTripsView, DriversView, EvChargingView, ServiceAreasView, UsersAndDispatchersView, VehiclesView,
} from '@/features/admin/AdminSubViews.jsx';
import FinanceWorkspace from '@/features/admin/FinanceWorkspace.jsx';
import { cn, peso } from '@/lib/utils.js';

const portalScopes = [
  { id: 'super_admin', title: 'Technical / Super Admin', scope: 'All organizations & system architecture', permissions: ROLE_PERMISSIONS.super_admin },
  { id: 'management', title: 'Cooperative Management', scope: 'Assigned organization operations, fleet & audit', permissions: ROLE_PERMISSIONS.management },
  { id: 'dispatch', title: 'Dispatch Command', scope: 'Queue, hotline, EV Range Guard matching', permissions: ROLE_PERMISSIONS.dispatch },
  { id: 'finance', title: 'Finance & Oversight', scope: 'Cash/QR Ph verification, remittances & reports', permissions: ROLE_PERMISSIONS.finance },
  { id: 'driver', title: 'Driver Mobile App', scope: 'Assigned trips, street-hail, EV status & remittance', permissions: ROLE_PERMISSIONS.driver },
  { id: 'passenger', title: 'Passenger App', scope: 'Own bookings, tracking, payments & feedback', permissions: ROLE_PERMISSIONS.passenger },
];

const sidebarGroups = [
  {
    label: 'PLATFORM & USERS',
    items: [
      { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard },
      { id: 'organizations', label: 'Organizations', icon: Building2 },
      { id: 'users', label: 'User Management', icon: Users },
      { id: 'drivers', label: 'Driver Management', icon: CarFront },
      { id: 'dispatchers', label: 'Dispatcher Management', icon: Radio },
      { id: 'access', label: 'Roles & Permissions', icon: ShieldCheck },
    ],
  },
  {
    label: 'FLEET & OPERATIONS',
    items: [
      { id: 'vehicles', label: 'Vehicle & Fleet Mgmt', icon: CarFront },
      { id: 'bookings', label: 'Booking & Trip Mgmt', icon: CalendarClock },
      { id: 'ev', label: 'EV & Charging Mgmt', icon: BatteryCharging },
    ],
  },
  {
    label: 'FINANCE & FARES',
    items: [
      { id: 'fares', label: 'Fare & Discount Mgmt', icon: MapPin },
      { id: 'finance', label: 'Payments, Ledger & Recon', icon: Wallet },
    ],
  },
  {
    label: 'SYSTEM & GOVERNANCE',
    items: [
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2 },
      { id: 'audit', label: 'Audit Logs', icon: Activity },
      { id: 'settings', label: 'System Settings & Backup', icon: Settings },
    ],
  },
];

function StatusLabel({ status }) {
  const variant = status === 'Pilot active' ? 'success' : status === 'Setup sample' ? 'warning' : 'outline';
  return <Badge variant={variant} className="text-[10px] font-bold">{status}</Badge>;
}

export default function SuperAdminDashboard() {
  const {
    appSurface, currentUser, strictAuthMode, organizations, auditLogs, storageMode, wsConnected, activity, drivers, stats, pilotMetrics,
    setWorkspace, createOrganization,
  } = useApp();

  const [section, setSection] = useState('overview');
  const [query, setQuery] = useState('');
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgRegion, setOrgRegion] = useState('');

  const role = strictAuthMode && currentUser?.role ? currentUser.role : 'super_admin';
  const canViewPlatform = hasPermission(role, 'platform.overview.read');

  const visibleOrganizations = useMemo(() => organizations.filter(org =>
    `${org.id} ${org.name} ${org.region}`.toLowerCase().includes(query.toLowerCase()),
  ), [organizations, query]);

  if (!canViewPlatform) {
    return (
      <div className="mx-auto mt-10 max-w-xl px-4">
        <Alert variant="destructive">
          <AlertDescription>This account does not have access to the Super Admin Web System.</AlertDescription>
        </Alert>
      </div>
    );
  }

  async function handleCreateOrg(e) {
    e.preventDefault();
    const res = await createOrganization({ name: orgName, region: orgRegion });
    if (res) {
      setOrgName('');
      setOrgRegion('');
      setNewOrgOpen(false);
    }
  }

  const activeTitle = sidebarGroups.flatMap(g => g.items).find(i => i.id === section)?.label || 'Super Admin Console';

  return (
    <>
      <PortalShell
        portalEyebrow="SUPER ADMIN WEB SYSTEM"
        portalTitle="Central Control"
        groups={sidebarGroups}
        activeId={section}
        onSelect={setSection}
        pageEyebrow="SUPER ADMIN WEB SYSTEM"
        pageTitle={activeTitle}
        pageSubtitle="Platform governance, user/driver/dispatcher CRUD, fleet & fare policies, ledger reconciliation, analytics, audit logs & backup recovery."
        headerRight={(
          <Badge variant="outline" className="gap-2 rounded-xl border-[#d3e4dd] bg-[#f7faf9] px-3.5 py-2 text-xs font-bold text-[#19453a]">
            <Database size={14} className="text-[#1f7a5c]" />
            {storageMode === 'supabase' ? 'Supabase Live' : 'Local Store'} · {wsConnected ? 'WS Active' : 'WS Sync'}
          </Badge>
        )}
      >
        {section === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              <PortalStatCard icon={Building2} label="Organizations" value={organizations.length} note="Multi-tenant directory" tone="emerald" />
              <PortalStatCard icon={CarFront} label="Active EV fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note="BUKTRAMCO pilot units" tone="emerald" />
              <PortalStatCard icon={Users} label="Active bookings" value={stats.activeBookings} note={`${stats.completedCount} completed trips`} tone="sky" />
              <PortalStatCard icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Phase I Cash & QR Ph" tone="emerald" />
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-[#edf3f0] pb-4">
                  <div>
                    <CardTitle>Organizations</CardTitle>
                    <CardDescription>Global cooperative directory</CardDescription>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setSection('organizations')} className="text-xs font-bold">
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
                      <StatusLabel status={org.status} />
                      {org.id === 'ORG-001' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => (appSurface === 'super-admin' ? window.open('http://localhost:5173/admin', '_blank', 'noopener') : setWorkspace('admin-client'))}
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

              <Card className="flex flex-col justify-between bg-gradient-to-b from-white to-[#f8fbfa]">
                <CardHeader>
                  <CardTitle>Central Backend Stack</CardTitle>
                  <CardDescription>Node.js, REST, WebSockets, Supabase & PostGIS</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Frontend Portals</div>
                    <div className="mt-0.5 font-bold text-[#14352e]">React + JavaScript + Tailwind CSS + shadcn/ui</div>
                  </div>
                  <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Central API & Realtime</div>
                    <div className="mt-0.5 font-bold text-[#14352e]">Node.js + Express REST + WebSockets (<code>/ws</code>) + RBAC</div>
                  </div>
                  <div className="rounded-xl border border-[#e3ede8] bg-white p-3">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d8c83]">Database Engine</div>
                    <div className="mt-0.5 font-bold text-[#14352e]">
                      {storageMode === 'supabase' ? 'Supabase PostgreSQL + PostGIS' : 'Local Store + PostGIS SQL migrations ready'}
                    </div>
                  </div>
                  <Button size="sm" onClick={() => setSection('settings')} className="mt-2 h-9.5 w-full rounded-xl text-xs font-bold">
                    <Settings size={13} /> Open System Settings & Backup
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {section === 'organizations' && (
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Organization directory</CardTitle>
                <CardDescription>Manage multi-tenant cooperatives</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
                  <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search organizations..." className="h-9 w-56 pl-8 text-xs" />
                </div>
                <Button size="sm" onClick={() => setNewOrgOpen(true)}><Plus size={14} /> Add organization</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Organization</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead>EV units</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Access</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleOrganizations.map(org => (
                    <TableRow key={org.id}>
                      <TableCell>
                        <div className="font-extrabold text-[#12332c]">{org.name}</div>
                        <div className="text-[10.5px] font-medium text-[#6d8c83]">{org.id}</div>
                      </TableCell>
                      <TableCell className="text-xs font-medium">{org.region}</TableCell>
                      <TableCell className="text-xs font-extrabold tabular-nums text-[#184a3a]">{org.units}</TableCell>
                      <TableCell className="text-xs tabular-nums">{org.members}</TableCell>
                      <TableCell><StatusLabel status={org.status} /></TableCell>
                      <TableCell className="text-xs text-[#607f76]">{org.scope}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {section === 'users' && <UsersAndDispatchersView title="User Management (All Roles)" />}
        {section === 'drivers' && <DriversView />}
        {section === 'dispatchers' && <UsersAndDispatchersView filterRole="dispatch" title="Dispatcher Management" />}
        {section === 'vehicles' && <VehiclesView />}
        {section === 'bookings' && <BookingsTripsView />}
        {section === 'ev' && <EvChargingView />}
        {section === 'fares' && <ServiceAreasView />}
        {section === 'finance' && <FinanceWorkspace embedded />}
        {section === 'settings' && <BackupAndSystemView />}

        {section === 'access' && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {portalScopes.map(portal => (
              <Card key={portal.id} className="flex flex-col">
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
        )}

        {section === 'analytics' && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>7-Day Channel Volume</CardTitle>
                <CardDescription>Digital app bookings vs traditional street-hail volume</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6efec" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#5e7c73' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d9e8e2', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="digital" name="Digital Bookings" fill="#184a3a" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="streetHail" name="Street Hail" fill="#e6a23c" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader className="border-b border-[#edf3f0] pb-3.5">
                  <CardTitle>Driver Earnings Leaderboard</CardTitle>
                  <CardDescription>Today&apos;s cooperative shift ranking</CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-[#edf3f0] pt-1">
                  {[...drivers].sort((a, b) => b.earnings - a.earnings).map((d, idx) => (
                    <div key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold tabular-nums',
                          idx === 0 ? 'bg-amber-100 text-amber-800' : 'bg-[#eef5f2] text-[#184a3a]',
                        )}>
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-extrabold text-[#12332c]">{d.name}</div>
                          <div className="text-[10.5px] text-[#6d8c83]">{d.unit} · {d.tripsToday} trips</div>
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-[#144736] tabular-nums">{peso(d.earnings)}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-[#edf3f0] pb-3.5">
                  <CardTitle>Pilot SLA Targets (Slide 12)</CardTitle>
                  <CardDescription>Live evaluation benchmark readouts</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2.5 pt-4 sm:grid-cols-2">
                  {(pilotMetrics?.targets || []).map(t => (
                    <div key={t.id} className="rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-3 text-xs">
                      <div className="font-bold text-[#4e6e65]">{t.label}</div>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <strong className="text-sm font-extrabold text-[#144736] tabular-nums">{t.target}</strong>
                        <span className="rounded-md bg-[#e3f3ec] px-2 py-0.5 text-[10px] font-bold text-[#144736]">Live: {t.liveValue}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {section === 'audit' && (
          <Card>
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
        )}
      </PortalShell>

      <Dialog open={newOrgOpen} onOpenChange={setNewOrgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Cooperative Organization</DialogTitle>
            <DialogDescription>Register a new tenant workspace in the platform directory.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateOrg} className="space-y-3">
            <div><Label>Organization name</Label><Input value={orgName} onChange={e => setOrgName(e.target.value)} required className="mt-1" /></div>
            <div><Label>Operating region</Label><Input value={orgRegion} onChange={e => setOrgRegion(e.target.value)} required className="mt-1" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setNewOrgOpen(false)}>Cancel</Button>
              <Button type="submit">Create tenant</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
