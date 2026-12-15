import React, { useState } from 'react';
import { ChevronDown, ChevronUp, LifeBuoy, Send } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import SosEmergencyButton from '@/components/mobile/SosEmergencyButton.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import StatusBadge from '@/components/ui/StatusBadge.jsx';

/**
 * Shared mobile Support & Help Desk card embedded in both Passenger Account
 * and Driver Profile tabs for submitting complaints, lost & found, and disputes.
 */
export default function SupportRequestCard({ relatedBookings = [] }) {
  const { supportTickets, createSupportTicket } = useApp();
  const [open, setOpen] = useState(false);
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
    <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ebf6f1] text-[#184a3a]">
            <LifeBuoy size={15} />
          </div>
          <div>
            <div className="font-extrabold text-[#12332c]">
              Support &amp; Assistance ({(supportTickets || []).length})
            </div>
            <div className="text-[10.5px] text-[#6d8c83]">Complaints, lost &amp; found, fare disputes &amp; help</div>
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-[#5d7e74]" /> : <ChevronDown size={16} className="text-[#5d7e74]" />}
      </button>

      {open && (
        <div className="mt-3.5 space-y-3.5 border-t border-emerald-950/[0.06] pt-3.5">
          <SosEmergencyButton />
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10.5px] font-bold text-[#527369]">Topic</Label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2 text-xs font-bold"
                >
                  <option value="Lost & Found">Lost &amp; Found</option>
                  <option value="Fare Dispute">Fare Dispute</option>
                  <option value="Complaint">Complaint</option>
                  <option value="Incident">Incident Report</option>
                  <option value="Account Help">Account Help</option>
                  <option value="General">General Inquiry</option>
                </select>
              </div>
              <div>
                <Label className="text-[10.5px] font-bold text-[#527369]">Urgency</Label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2 text-xs font-bold"
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            {relatedBookings.length > 0 && (
              <div>
                <Label className="text-[10.5px] font-bold text-[#527369]">Trip Reference (optional)</Label>
                <select
                  value={bookingId}
                  onChange={e => setBookingId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-input bg-white px-2 text-xs font-bold"
                >
                  <option value="">General (No specific trip)</option>
                  {relatedBookings.slice(0, 8).map(b => (
                    <option key={b.id} value={b.id}>{b.id} · {b.pickup} → {b.dropoff}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <Label className="text-[10.5px] font-bold text-[#527369]">Subject</Label>
              <Input
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Short summary of your request"
                className="mt-1 h-9 text-xs"
                required
              />
            </div>

            <div>
              <Label className="text-[10.5px] font-bold text-[#527369]">Details</Label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Provide trip details or concern..."
                className="mt-1 w-full rounded-xl border border-input bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
                required
              />
            </div>

            <Button type="submit" size="sm" disabled={busy} className="h-9 w-full gap-1.5 rounded-xl text-xs font-bold">
              <Send size={13} />
              {busy ? 'Sending...' : 'Submit Support Request'}
            </Button>
          </form>

          {(supportTickets || []).length > 0 && (
            <div className="space-y-2 border-t border-emerald-950/[0.06] pt-3">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#527369]">Your Recent Requests</div>
              {supportTickets.slice(0, 5).map(t => (
                <div key={t.id} className="rounded-xl border border-[#dfeae5] bg-[#f8fbfa] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-extrabold text-[#12332c]">{t.id} · {t.category}</span>
                    <StatusBadge status={t.status} className="px-1.5 py-0 text-[9px]" />
                  </div>
                  <div className="mt-1 font-bold text-[#14352d]">{t.subject}</div>
                  {t.resolutionNote && (
                    <div className="mt-1 rounded-lg bg-white px-2 py-1 text-[10.5px] text-[#1d4c3e]">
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
