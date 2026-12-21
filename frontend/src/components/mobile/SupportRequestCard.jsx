import React, { useState } from 'react';
import { ChevronDown, ChevronUp, LifeBuoy, Send } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, Textarea } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select } from '@/components/ui/select.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Shared mobile Support & Help Desk card embedded in both Passenger Account
 * and Driver Profile tabs for submitting complaints, lost & found, and disputes.
 */
export default function SupportRequestCard({ relatedBookings = [], defaultOpen = false }) {
  const { supportTickets, createSupportTicket } = useApp();
  const [open, setOpen] = useState(defaultOpen);
  const [category, setCategory] = useState('Lost & Found');
  const [priority, setPriority] = useState('normal');
  const [bookingId, setBookingId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await createSupportTicket({
        category,
        priority,
        bookingId,
        subject,
        description,
      });
      if (created) {
        setSubject('');
        setDescription('');
        setBookingId('');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]">
            <LifeBuoy size={15} />
          </div>
          <div>
            <div className="font-bold text-[#0b1f3a]">
              Support &amp; Assistance ({(supportTickets || []).length})
            </div>
            <div className="text-[11px] text-slate-500">Complaints, lost &amp; found, fare disputes &amp; help</div>
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
      </button>

      {open && (
        <div className="mt-3.5 space-y-3.5 border-t border-slate-100 pt-3.5">
          <SosEmergencyButton />
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="support-topic" className="text-[10.5px] font-bold text-[#64748b]">Topic</Label>
                <Select id="support-topic"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="mt-1 h-9 w-full text-xs font-bold"
                >
                  <option value="Lost & Found">Lost &amp; Found</option>
                  <option value="Fare Dispute">Fare Dispute</option>
                  <option value="Complaint">Complaint</option>
                  <option value="Incident">Incident Report</option>
                  <option value="Account Help">Account Help</option>
                  <option value="General">General Inquiry</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="support-priority" className="text-[10.5px] font-bold text-[#64748b]">Urgency</Label>
                <Select id="support-priority"
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                  className="mt-1 h-9 w-full text-xs font-bold"
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
            </div>

            {relatedBookings.length > 0 && (
              <div>
                <Label htmlFor="support-trip" className="text-[10.5px] font-bold text-[#64748b]">Trip Reference (optional)</Label>
                <Select id="support-trip"
                  value={bookingId}
                  onChange={e => setBookingId(e.target.value)}
                  className="mt-1 h-9 w-full text-xs font-bold"
                >
                  <option value="">General (No specific trip)</option>
                  {relatedBookings.slice(0, 8).map(b => (
                    <option key={b.id} value={b.id}>{b.id} · {b.pickup} → {b.dropoff}</option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="support-subject" className="text-[10.5px] font-bold text-[#64748b]">Subject</Label>
              <Input id="support-subject" maxLength={140}
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Short summary of your request"
                className="mt-1 h-9.5 rounded-lg border-slate-200 bg-slate-50/70 text-xs focus:bg-white"
                required
              />
            </div>

            <div>
              <Label htmlFor="support-details" className="text-[10.5px] font-bold text-[#64748b]">Details</Label>
              <Textarea id="support-details" maxLength={2000}
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Provide trip details or concern..."
                className="mt-1 min-h-[80px] rounded-lg border-slate-200 bg-slate-50/70 text-xs focus:bg-white"
                required
              />
            </div>

            <Button type="submit" size="sm" disabled={busy} className="h-9 w-full gap-1.5 rounded-xl text-xs font-bold">
              <Send size={13} />
              {busy ? 'Sending...' : 'Submit Support Request'}
            </Button>
          </form>

          {(supportTickets || []).length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-[11px] font-semibold text-slate-500">Your Recent Requests</div>
              {supportTickets.slice(0, 5).map(t => (
                <div key={t.id} className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-extrabold text-[#0b1f3a]">{t.id} · {t.category}</span>
                    <StatusBadge status={t.status} className="px-1.5 py-0 text-[9px]" />
                  </div>
                  <div className="mt-1 font-bold text-[#0b1f3a]">{t.subject}</div>
                  {t.resolutionNote && (
                    <div className="mt-1 rounded-lg bg-white px-2 py-1 text-[10.5px] text-[#2563eb]">
                      <strong>Support:</strong> {t.resolutionNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
