import { useMemo, useState } from 'react';
import {
  Activity, ArrowRight, BatteryCharging, Building2, CalendarClock, CarFront, Database, FileBarChart2, LayoutDashboard, MapPin, Plus, Radio, Search, Settings, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/app/context.jsx';
import { ROLE_PERMISSIONS, hasPermission } from '@/app/permissions.js';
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
    group: 'PLATFORM & USERS',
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
    group: 'FLEET & OPERATIONS',
    items: [
      { id: 'vehicles', label: 'Vehicle & Fleet Mgmt', icon: CarFront },
      { id: 'bookings', label: 'Booking & Trip Mgmt', icon: CalendarClock },
      { id: 'ev', label: 'EV & Charging Mgmt', icon: BatteryCharging },
    ],
  },
  {
    group: 'FINANCE & FARES',
    items: [
      { id: 'fares', label: 'Fare & Discount Mgmt', icon: MapPin },
      { id: 'finance', label: 'Payments, Ledger & Recon', icon: Wallet },
    ],
  },
  {
    group: 'SYSTEM & GOVERNANCE',
    items: [
      { id: 'analytics', label: 'Reports & Analytics', icon: FileBarChart2 },
      { id: 'audit', label: 'Audit Logs', icon: Activity },
      { id: 'settings', label: 'System Settings & Backup', icon: Settings },
    ],
  },
];

function StatusLabel({ status }) {
  const variant = status === 'Pilot active' ? 'success' : status === 'Setup sample' ? 'warning' : 'outline';
  return <Badge variant={variant} className="text-[10px]">{status}</Badge>;
}

export default function SuperAdminDashboard() {
  const {
    currentUser, strictAuthMode, organizations, auditLogs, storageMode, wsConnected, activity, drivers, stats, pilotMetrics,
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

  return (
    <div className="mx-auto flex max-w-[1600px] gap-0 px-4 py-6">
      {/* Super Admin Sidebar */}
      <aside className="hidden w-[250px] shrink-0 pr-5 lg:block">
        <div className="sticky top-24 space-y-4">
          <div className="px-2">
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#7a9490]">SUPER ADMIN WEB SYSTEM</div>
            <div className="mt-1 text-lg font-bold text-[#183a35]">Central Control</div>
          </div>
          {sidebarGroups.map(g => (
            <div key={g.group}>
              <div className="px-3 pb-1.5 text-[10px] font-bold tracking-[0.16em] text-[#8aa3a0]">{g.group}</div>
              <div className="space-y-0.5">
                {g.items.map(item => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSection(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                        active ? 'bg-[#184a3a] text-white shadow-sm' : 'text-[#456a62] hover:bg-[#eaf3f0]',
                      )}
                    >
                      <Icon size={15} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Mobile quick nav */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {sidebarGroups.flatMap(g => g.items).map(item => (
            <Button key={item.id} size="sm" variant={section === item.id ? 'default' : 'outline'} onClick={() => setSection(item.id)} className="shrink-0 text-xs">
              {item.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[#d5e8dd] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#47805f]">
              <ShieldCheck size={12} /> Super Admin Web System
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#17372e] sm:text-[30px]">
              {sidebarGroups.flatMap(g => g.items).find(i => i.id === section)?.label || 'Super Admin Console'}
            </h1>
            <p className="mt-1 text-sm text-[#789087]">
              Platform governance, user/driver/dispatcher CRUD, fleet & fare policies, ledger reconciliation, analytics, audit logs & backup recovery.
            </p>
          </div>
          <Badge variant="outline" className="gap-2 bg-white px-3.5 py-2 text-xs">
            <Database size={14} className="text-[#4a916a]" />
            {storageMode === 'supabase' ? 'Supabase Live' : 'Local Store'} · {wsConnected ? 'WS Active' : 'WS Sync'}
          </Badge>
        </div>

        {section === 'overview' && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <Metric icon={Building2} label="Organizations" value={organizations.length} note="Multi-tenant directory" />
              <Metric icon={CarFront} label="Active EV fleet" value={`${stats.activeFleet} / ${stats.totalFleet}`} note="BUKTRAMCO pilot units" />
              <Metric icon={Users} label="Active bookings" value={stats.activeBookings} note={`${stats.completedCount} completed`} />
              <Metric icon={Wallet} label="Recorded fares" value={peso(stats.recordedFares)} note="Phase I Cash & QR Ph" />
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle className="text-base">Organizations</CardTitle>
                    <CardDescription>Global cooperative directory</CardDescription>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setSection('organizations')}>
                    View directory <ArrowRight size={14} />
                  </Button>
                </CardHeader>
                <CardContent className="divide-y divide-[#edf1ee] p-0">
                  {organizations.map(org => (
                    <div key={org.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ec] text-[#43815d]">
                        <Building2 size={18} />
                      </div>
                      <div className="min-w-[180px] flex-1">
                        <div className="text-sm font-bold text-[#315440]">{org.name}</div>
                        <div className="mt-0.5 text-[10px] text-[#8da198]">{org.id} · {org.region} · {org.units} EV units</div>
                      </div>
                      <StatusLabel status={org.status} />
                      {org.id === 'ORG-001' ? (
                        <Button size="sm" variant="outline" onClick={() => setWorkspace('admin-client')} className="h-7 text-[10px]">
                          Open client portal
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">Sample tenant</Badge>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Central Backend Stack</CardTitle>
                  <CardDescription>Node.js, REST, WebSockets, Supabase & PostGIS</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="rounded-xl bg-[#f7faf8] p-3"><strong>Frontend:</strong> React + JavaScript + Tailwind CSS + shadcn/ui</div>
                  <div className="rounded-xl bg-[#f7faf8] p-3"><strong>Central API:</strong> Node.js + Express REST + WebSockets (<code>/ws</code>) + RBAC</div>
                  <div className="rounded-xl bg-[#f7faf8] p-3"><strong>Database:</strong> {storageMode === 'supabase' ? 'Supabase PostgreSQL + PostGIS' : 'Local Store + PostGIS SQL migrations ready'}</div>
                  <Button size="sm" variant="outline" onClick={() => setSection('settings')} className="w-full">
                    Open System Settings & Backup
                  </Button>
                </CardContent>
              </Card>
            </div>
          </>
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
                  <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
                  <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search organizations" className="h-9 w-56 pl-8 text-xs" />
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
                      <TableCell><div className="font-bold">{org.name}</div><div className="text-[10px] text-muted-foreground">{org.id}</div></TableCell>
                      <TableCell className="text-xs">{org.region}</TableCell>
                      <TableCell className="text-xs font-semibold">{org.units}</TableCell>
                      <TableCell className="text-xs">{org.members}</TableCell>
                      <TableCell><StatusLabel status={org.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{org.scope}</TableCell>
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
        {section === 'finance' && <FinanceWorkspace />}
        {section === 'settings' && <BackupAndSystemView />}

        {section === 'access' && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {portalScopes.map(portal => (
              <Card key={portal.id}>
                <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
                  <div>
                    <CardTitle className="text-base">{portal.title}</CardTitle>
                    <CardDescription>{portal.scope}</CardDescription>
                  </div>
                  <ShieldCheck size={18} className="text-[#57906a]" />
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {portal.permissions.map(p => (
                      <li key={p} className="flex items-center gap-2 rounded-lg bg-[#f7faf8] px-3 py-1.5 text-[11px] text-[#5d786b]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#6ea07b]" />{p}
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
                <CardTitle>Reports & Analytics — 7-Day Channel Volume</CardTitle>
                <CardDescription>Digital app bookings vs traditional street-hail volume</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6efec" vertical={false} />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="digital" name="Digital Bookings" fill="#184a3a" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="streetHail" name="Street Hail" fill="#e6a23c" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Driver Earnings Leaderboard</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-[#edf1ee]">
                  {[...drivers].sort((a, b) => b.earnings - a.earnings).map(d => (
                    <div key={d.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div><strong>{d.name}</strong> ({d.unit}) · {d.tripsToday} trips</div>
                      <div className="font-bold text-[#184a3a]">{peso(d.earnings)}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Pilot SLA Targets (Slide 12)</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 sm:grid-cols-2">
                  {(pilotMetrics?.targets || []).map(t => (
                    <div key={t.id} className="rounded-xl border border-border bg-[#f9fbfa] p-3 text-xs">
                      <div className="font-semibold text-[#537266]">{t.label}</div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <strong className="text-sm text-[#184a3a]">{t.target}</strong>
                        <span className="text-[11px]">Live: {t.liveValue}</span>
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
                      <TableCell className="text-xs whitespace-nowrap">{new Date(log.createdAt).toLocaleString('en-PH')}</TableCell>
                      <TableCell className="text-xs font-semibold">{log.actorName} ({log.actorRole})</TableCell>
                      <TableCell><Badge variant="outline">{log.action}</Badge></TableCell>
                      <TableCell className="text-xs font-bold">{log.entityId || log.entityType}</TableCell>
                      <TableCell className="max-w-[280px] truncate text-[11px] text-muted-foreground">{JSON.stringify(log.details)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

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
    </div>
  );
}

function Metric({ icon: Icon, label, value, note }) {
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f3ec] text-[#43815d]"><Icon size={18} /></span>
        <div className="mt-4 text-2xl font-bold text-[#193a30]">{value}</div>
        <div className="mt-1 text-xs font-semibold text-[#527267]">{label}</div>
        <div className="mt-1 text-[10px] text-[#91a39b]">{note}</div>
      </CardContent>
    </Card>
  );
}
