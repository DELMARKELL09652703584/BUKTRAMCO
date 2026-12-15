import React, { useMemo, useState } from 'react';
import { LifeBuoy, MessageSquarePlus, Search } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import PortalStatCard from '@/components/portal/PortalStatCard.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

const STATUS_OPTIONS = ['open', 'in-review', 'escalated', 'resolved', 'closed'];
const CATEGORIES = ['General', 'Complaint', 'Lost & Found', 'Fare Dispute', 'Incident', 'Account Help'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

/**
 * Customer Support & Incident Tickets console shared by Customer Support Officer (CS - A),
 * Operations Manager (OM - A), Cooperative Admin (CA - V), and Dispatch (DP - L).
 */
export default function SupportTicketsPage({ embedded = false }) {
  const { currentUser, supportTickets, bookings, createSupportTicket, updateSupportTicket } = useApp();
  const role = currentUser?.role || 'customer_support';
  const canManage = hasPermission(role, 'support.manage.own');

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
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    const text = `${t.id} ${t.requesterName} ${t.category} ${t.subject} ${t.bookingId || ''}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [supportTickets, statusFilter, query]);

  const counts = useMemo(() => ({
    open: (supportTickets || []).filter(t => t.status === 'open').length,
    inReview: (supportTickets || []).filter(t => t.status === 'in-review').length,
    escalated: (supportTickets || []).filter(t => t.status === 'escalated').length,
    resolved: (supportTickets || []).filter(t => ['resolved', 'closed'].includes(t.status)).length,
  }), [supportTickets]);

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
    <div className="space-y-4">
      {!embedded && (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <PortalStatCard label="Open Requests" value={counts.open} note="Needs initial triage" tone="amber" />
          <PortalStatCard label="In Review" value={counts.inReview} note="Currently handled by staff" tone="sky" />
          <PortalStatCard label="Escalated" value={counts.escalated} note="Forwarded to Operations Manager" tone="rose" />
          <PortalStatCard label="Resolved / Closed" value={counts.resolved} note="Completed cases" tone="emerald" />
        </div>
      )}

      <Card className="admin-surface-card">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LifeBuoy size={18} className="text-[#184a3a]" />
              Customer Support &amp; Incident Tickets
            </CardTitle>
            <CardDescription>
              {canManage
                ? 'Manage passenger & driver complaints, lost items, fare disputes, and incident resolutions.'
                : 'View-only inspection of cooperative customer support tickets and resolutions.'}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-[#7a968e]" />
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search tickets..."
                className="h-9 w-48 pl-8 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-input bg-white px-3 text-xs font-bold text-[#184a3a]"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s.replace('-', ' ')}</option>
              ))}
            </select>
            {canManage && (
              <Button size="sm" onClick={() => setNewOpen(true)} className="h-9 rounded-xl font-bold">
                <MessageSquarePlus size={14} /> Log Ticket
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-[#edf3f0]">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No support tickets match the current filter.</p>
          ) : visible.map(t => (
            <div key={t.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#12332c]">{t.id}</span>
                  <StatusBadge status={t.status} />
                  <Badge variant={t.priority === 'urgent' || t.priority === 'high' ? 'warning' : 'outline'} className="text-[10px] font-bold uppercase">
                    {t.priority}
                  </Badge>
                  <span className="rounded-md bg-[#f1f6f4] px-2 py-0.5 text-[10.5px] font-bold text-[#3f6459]">
                    {t.category}
                  </span>
                  {t.bookingId && (
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-sky-700">
                      {t.bookingId}
                    </span>
                  )}
                </div>
                <div className="text-sm font-extrabold text-[#102924]">{t.subject}</div>
                <p className="text-xs leading-relaxed text-[#4f7067]">{t.description}</p>
                <div className="text-[11px] font-medium text-[#6d8c83]">
                  Submitted by <strong>{t.requesterName}</strong> ({t.requesterRole}) · Assigned to{' '}
                  <span className="font-bold text-[#184a3a]">{String(t.assignedToRole || 'customer_support').replace('_', ' ')}</span>
                </div>
                {t.resolutionNote && (
                  <div className="rounded-xl border border-emerald-200/80 bg-[#f2faf5] px-3 py-2 text-xs text-[#1d4c3e]">
                    <strong>Resolution:</strong> {t.resolutionNote} {t.resolvedBy ? `— ${t.resolvedBy}` : ''}
                  </div>
                )}
              </div>
              {canManage && (
                <Button type="button" size="sm" variant="outline" onClick={() => openEdit(t)} className="h-8 rounded-xl text-xs font-bold">
                  Update / Resolve
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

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
                <select value={category} onChange={e => setCategory(e.target.value)} className="h-9 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <select value={priority} onChange={e => setPriority(e.target.value)} className="h-9 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold">
                  {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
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
                className="w-full rounded-xl border border-input bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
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
                <select value={editStatus} onChange={e => setEditStatus(e.target.value)} className="h-9 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold">
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Escalate / Assign Team</Label>
                <select value={editAssignee} onChange={e => setEditAssignee(e.target.value)} className="h-9 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold">
                  <option value="customer_support">Customer Support</option>
                  <option value="operations_manager">Operations Manager</option>
                  <option value="dispatch">Dispatch</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Resolution / Action Notes</Label>
              <textarea
                rows={3}
                value={editResolution}
                onChange={e => setEditResolution(e.target.value)}
                placeholder="Notes shared with requester and management..."
                className="w-full rounded-xl border border-input bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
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
