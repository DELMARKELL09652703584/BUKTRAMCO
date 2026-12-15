import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, LifeBuoy, MessageSquarePlus, Star } from 'lucide-react';
import { AdminEmptyState, AdminSearchInput, AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

const STATUS_OPTIONS = ['open', 'in-review', 'escalated', 'resolved', 'closed'];
const CATEGORIES = ['General', 'Complaint', 'Lost & Found', 'Fare Dispute', 'Incident', 'Account Help'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

/**
 * Customer Support, Incident Tickets, and Passenger Feedback / Driver Rating Reviews console.
 */
export default function SupportTicketsPage({ embedded = false }) {
  const { currentUser, supportTickets, bookings, createSupportTicket, updateSupportTicket } = useApp();
  const role = currentUser?.role || 'customer_support';
  const canManage = hasPermission(role, 'support.manage.own');

  const [activeTab, setActiveTab] = useState('tickets');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Complaint');
  const [priority, setPriority] = useState('normal');
  const [bookingId, setBookingId] = useState('');
  const [description, setDescription] = useState('');

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [editStatus, setEditStatus] = useState('in-review');
  const [editAssignee, setEditAssignee] = useState('customer_support');
  const [editResolution, setEditResolution] = useState('');

  const visible = useMemo(() => (supportTickets || []).filter(t => {
    if (statusFilter === 'group_resolved') {
      if (!['resolved', 'closed'].includes(t.status)) return false;
    } else if (statusFilter !== 'all' && t.status !== statusFilter) {
      return false;
    }
    const text = `${t.id} ${t.requesterName} ${t.category} ${t.subject} ${t.bookingId || ''}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [supportTickets, statusFilter, query]);

  const feedbackReviews = useMemo(() => {
    const map = new Map();
    const list = [];
    for (const b of (bookings || [])) {
      if (b.feedback && Number.isFinite(Number(b.feedback.rating))) {
        list.push({
          bookingId: b.id,
          passenger: b.passenger,
          driver: b.driver || 'Unassigned',
          unit: b.unit || '—',
          route: `${b.pickup} → ${b.dropoff}`,
          rating: Number(b.feedback.rating),
          comment: b.feedback.comment || 'No written comment',
          submittedAt: b.feedback.submittedAt || b.completedAtIso || b.requestedAtIso,
        });
        if (b.driver) {
          const prev = map.get(b.driver) || { driver: b.driver, count: 0, total: 0 };
          prev.count += 1;
          prev.total += Number(b.feedback.rating);
          map.set(b.driver, prev);
        }
      }
    }
    const driverAverages = Array.from(map.values())
      .map(d => ({ ...d, avg: d.count ? (d.total / d.count).toFixed(2) : '0.00' }))
      .sort((a, b) => Number(b.avg) - Number(a.avg));
    return { list, driverAverages };
  }, [bookings]);

  const counts = useMemo(() => ({
    open: (supportTickets || []).filter(t => t.status === 'open').length,
    inReview: (supportTickets || []).filter(t => t.status === 'in-review').length,
    escalated: (supportTickets || []).filter(t => t.status === 'escalated').length,
    resolved: (supportTickets || []).filter(t => ['resolved', 'closed'].includes(t.status)).length,
  }), [supportTickets]);

  const toggleStatusCard = key => {
    setActiveTab('tickets');
    setStatusFilter(prev => (prev === key ? 'all' : key));
  };

  async function handleCreate(e) {
    e.preventDefault();
    const res = await createSupportTicket({ subject, category, priority, bookingId, description });
    if (res) {
      setSubject('');
      setBookingId('');
      setDescription('');
      setNewOpen(false);
    }
  }

  function openFollowUpFromReview(rev) {
    setCategory('Complaint');
    setPriority(rev.rating <= 2 ? 'high' : 'normal');
    setBookingId(rev.bookingId);
    setSubject(`Rating Follow-Up (${rev.rating}★) · ${rev.driver}`);
    setDescription(`Rider ${rev.passenger} rated ${rev.bookingId} (${rev.route}) ${rev.rating}/5 stars: "${rev.comment}"`);
    setNewOpen(true);
  }

  function openEdit(ticket) {
    setSelectedTicket(ticket);
    setEditStatus(ticket.status);
    setEditAssignee(ticket.assignedToRole || 'customer_support');
    setEditResolution(ticket.resolutionNote || '');
  }

  async function handleSaveUpdate(e) {
    e.preventDefault();
    if (!selectedTicket) return;
    const res = await updateSupportTicket(selectedTicket.id, {
      status: editStatus,
      assignedToRole: editAssignee,
      resolutionNote: editResolution,
    });
    if (res) setSelectedTicket(null);
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PortalStatCard
            icon={Clock}
            label="Open Requests"
            value={counts.open}
            note="Needs initial triage"
            tone="amber"
            active={activeTab === 'tickets' && statusFilter === 'open'}
            onClick={() => toggleStatusCard('open')}
          />
          <PortalStatCard
            icon={LifeBuoy}
            label="In Review"
            value={counts.inReview}
            note="Handled by support team"
            tone="sky"
            active={activeTab === 'tickets' && statusFilter === 'in-review'}
            onClick={() => toggleStatusCard('in-review')}
          />
          <PortalStatCard
            icon={AlertTriangle}
            label="Escalated"
            value={counts.escalated}
            note="Forwarded to Operations"
            tone="rose"
            active={activeTab === 'tickets' && statusFilter === 'escalated'}
            onClick={() => toggleStatusCard('escalated')}
          />
          <PortalStatCard
            icon={CheckCircle2}
            label="Resolved / Closed"
            value={counts.resolved}
            note="Completed support cases"
            tone="emerald"
            active={activeTab === 'tickets' && statusFilter === 'group_resolved'}
            onClick={() => toggleStatusCard('group_resolved')}
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="tickets">
            <LifeBuoy size={14} /> Support &amp; Incident Tickets ({visible.length})
          </TabsTrigger>
          <TabsTrigger value="ratings">
            <Star size={14} /> Driver Ratings &amp; Feedback ({feedbackReviews.list.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tickets">
          <Card className="admin-surface-card">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-4 space-y-0 border-b border-[#edf3f0] pb-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <LifeBuoy size={17} className="text-[#184a3a]" />
                  Support &amp; Incident Tickets ({visible.length})
                </CardTitle>
                <CardDescription>
                  {canManage
                    ? 'Track and resolve passenger or driver complaints, lost items, fare disputes, and emergency alerts.'
                    : 'Read-only view of cooperative customer support cases and resolutions.'}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <AdminSearchInput value={query} onChange={setQuery} placeholder="Search ticket, name, or trip..." />
                <AdminSelect aria-label="Filter ticket status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s} className="capitalize">{s.replace('-', ' ')}</option>
                  ))}
                </AdminSelect>
                {canManage && (
                  <Button size="sm" onClick={() => setNewOpen(true)} className="h-9.5 rounded-xl font-bold">
                    <MessageSquarePlus size={14} /> Log Ticket
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {visible.length === 0 ? (
                <div className="p-6">
                  <AdminEmptyState
                    icon={LifeBuoy}
                    title="No support tickets found"
                    description="Adjust your search or status filter to view all logged support inquiries."
                    actionLabel="Reset filters"
                    onAction={() => { setQuery(''); setStatusFilter('all'); }}
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#edf3f0]">
                  {visible.map(t => (
                    <div key={t.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#f9fcfb]">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#eef6f2] px-2 py-0.5 font-mono text-xs font-extrabold text-[#144736]">{t.id}</span>
                          <StatusBadge status={t.status} />
                          <Badge variant={t.priority === 'urgent' || t.priority === 'high' ? 'warning' : 'outline'} className="text-[10.5px] font-bold uppercase">
                            {t.priority}
                          </Badge>
                          <span className="rounded-md bg-[#f1f6f4] px-2 py-0.5 text-[11px] font-bold text-[#355a50]">
                            {t.category}
                          </span>
                          {t.bookingId && (
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700">
                              {t.bookingId}
                            </span>
                          )}
                        </div>
                        <div className="text-[14px] font-bold text-[#102924]">{t.subject}</div>
                        <p className="text-[13px] leading-relaxed text-[#47685e]">{t.description}</p>
                        <div className="text-xs font-medium text-[#607f76]">
                          Submitted by <strong className="text-[#143930]">{t.requesterName}</strong> ({t.requesterRole}) · Assigned to{' '}
                          <span className="font-bold capitalize text-[#184a3a]">{String(t.assignedToRole || 'customer_support').replace(/_/g, ' ')}</span>
                        </div>
                        {t.resolutionNote && (
                          <div className="rounded-xl border border-emerald-200/80 bg-[#f2faf5] px-3.5 py-2.5 text-xs text-[#1d4c3e]">
                            <strong>Resolution:</strong> {t.resolutionNote} {t.resolvedBy ? `— ${t.resolvedBy}` : ''}
                          </div>
                        )}
                      </div>
                      {canManage && (
                        <Button type="button" size="sm" variant="outline" onClick={() => openEdit(t)} className="h-8.5 rounded-xl border-[#cfe0d9] text-xs font-bold text-[#184a3a]">
                          Update / Resolve
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ratings" className="space-y-4">
          {feedbackReviews.driverAverages.length > 0 && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {feedbackReviews.driverAverages.map(d => (
                <Card key={d.driver} className="admin-surface-card">
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <div className="text-xs font-bold text-[#527067]">Driver Rating</div>
                      <div className="mt-0.5 text-sm font-extrabold text-[#102924]">{d.driver}</div>
                      <div className="text-[11px] text-[#607f76]">{d.count} trip review{d.count === 1 ? '' : 's'}</div>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-sm font-extrabold text-amber-800 ring-1 ring-amber-200 tabular-nums">
                      <Star size={14} className="fill-amber-500 text-amber-500" />
                      {d.avg}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card className="admin-surface-card">
            <CardHeader className="border-b border-[#edf3f0] pb-4">
              <CardTitle className="flex items-center gap-2">
                <Star size={17} className="text-amber-500" /> Passenger Feedback &amp; Driver Rating Reviews
              </CardTitle>
              <CardDescription>Review post-trip passenger ratings and escalate low ratings into support follow-up tickets.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {feedbackReviews.list.length ? (
                <div className="divide-y divide-[#edf3f0]">
                  {feedbackReviews.list.map(rev => (
                    <div key={rev.bookingId} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#f9fcfb]">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#eef6f2] px-2 py-0.5 font-mono text-xs font-extrabold text-[#144736]">{rev.bookingId}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200 tabular-nums">
                            <Star size={12} className="fill-amber-500 text-amber-500" /> {rev.rating}.0 / 5
                          </span>
                          <span className="text-xs font-bold text-[#102924]">{rev.driver} ({rev.unit})</span>
                        </div>
                        <p className="text-[13px] font-medium text-[#244b41]">&ldquo;{rev.comment}&rdquo;</p>
                        <div className="text-xs text-[#607f76]">
                          Rider: <strong>{rev.passenger}</strong> · Route: {rev.route}
                        </div>
                      </div>
                      {canManage && (
                        <Button type="button" size="sm" variant="outline" onClick={() => openFollowUpFromReview(rev)} className="h-8.5 rounded-xl border-[#cfe0d9] text-xs font-bold text-[#184a3a]">
                          Create Follow-Up Ticket
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6">
                  <AdminEmptyState
                    icon={Star}
                    title="No trip reviews submitted yet"
                    description="Completed ride ratings submitted by passengers will appear here for support review."
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Customer Support Ticket</DialogTitle>
            <DialogDescription>Record a passenger inquiry, complaint, lost &amp; found item, or incident report.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <AdminSelect value={category} onChange={e => setCategory(e.target.value)} className="w-full">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </AdminSelect>
              </div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <AdminSelect value={priority} onChange={e => setPriority(e.target.value)} className="w-full capitalize">
                  {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                </AdminSelect>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Booking Reference (optional)</Label>
              <Input
                value={bookingId}
                onChange={e => setBookingId(e.target.value)}
                list="support-bookings-list"
                placeholder="e.g. BK-2040"
              />
              <datalist id="support-bookings-list">
                {(bookings || []).slice(0, 12).map(b => (
                  <option key={b.id} value={b.id}>{b.passenger} ({b.pickup})</option>
                ))}
              </datalist>
            </div>
            <div className="space-y-1">
              <Label>Subject</Label>
              <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Short issue summary" required />
            </div>
            <div className="space-y-1">
              <Label>Details</Label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full rounded-xl border border-input bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit">Create Ticket</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedTicket)} onOpenChange={open => { if (!open) setSelectedTicket(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Support Ticket ({selectedTicket?.id})</DialogTitle>
            <DialogDescription>{selectedTicket?.subject}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveUpdate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Status</Label>
                <AdminSelect value={editStatus} onChange={e => setEditStatus(e.target.value)} className="w-full capitalize">
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
                </AdminSelect>
              </div>
              <div className="space-y-1">
                <Label>Assign Team</Label>
                <AdminSelect value={editAssignee} onChange={e => setEditAssignee(e.target.value)} className="w-full">
                  <option value="customer_support">Customer Support</option>
                  <option value="operations_manager">Operations Manager</option>
                  <option value="dispatch">Dispatch</option>
                </AdminSelect>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Resolution / Action Notes</Label>
              <textarea
                rows={3}
                value={editResolution}
                onChange={e => setEditResolution(e.target.value)}
                placeholder="Notes shared with requester and management..."
                className="w-full rounded-xl border border-input bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSelectedTicket(null)}>Cancel</Button>
              <Button type="submit">Save Ticket Update</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
