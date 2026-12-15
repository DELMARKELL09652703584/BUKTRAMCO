import React, { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { AdminSelect } from '@/admin/components/AdminPrimitives.jsx';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

/**
 * Cooperative Announcements broadcast card enabling Cooperative Admin &
 * Operations Manager to push real-time notices to Drivers, Passengers, or all users.
 */
export default function AnnouncementsCard() {
  const { currentUser, broadcastAnnouncement } = useApp();
  const canBroadcast = ['cooperative_admin', 'operations_manager', 'management'].includes(currentUser?.role);
  const [title, setTitle] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [type, setType] = useState('info');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!canBroadcast) return null;

  async function handleSend(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const sent = await broadcastAnnouncement({ title, targetRole, type, message });
      if (sent) {
        setTitle('');
        setMessage('');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="admin-surface-card">
      <CardHeader className="border-b border-[#edf3f0] pb-4">
        <CardTitle className="flex items-center gap-2">
          <Megaphone size={17} className="text-[#184a3a]" />
          Broadcast Cooperative Announcement
        </CardTitle>
        <CardDescription>
          Send official real-time advisories directly to Drivers, Passengers, Dispatchers, or all active accounts.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSend} className="grid gap-3.5 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Announcement Title</Label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Holiday Operating Hours / Weather Advisory"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Audience</Label>
              <AdminSelect value={targetRole} onChange={e => setTargetRole(e.target.value)} className="h-10 w-full">
                <option value="all">All Users</option>
                <option value="driver">Drivers Only</option>
                <option value="passenger">Passengers Only</option>
                <option value="dispatch">Dispatchers Only</option>
              </AdminSelect>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Priority</Label>
              <AdminSelect value={type} onChange={e => setType(e.target.value)} className="h-10 w-full">
                <option value="info">Information</option>
                <option value="success">Good News / Promo</option>
                <option value="alert">Urgent Advisory</option>
              </AdminSelect>
            </div>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label className="text-xs font-bold">Announcement Message</Label>
            <textarea
              rows={3}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Write official cooperative announcement..."
              className="w-full rounded-xl border border-input bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
              required
            />
          </div>
          <div className="flex justify-end md:col-span-2">
            <Button type="submit" disabled={busy} className="h-9.5 gap-1.5 rounded-xl text-xs font-bold">
              <Send size={13} />
              {busy ? 'Broadcasting...' : 'Send Announcement'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
