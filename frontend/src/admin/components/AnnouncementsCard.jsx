import React, { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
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
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Megaphone size={18} className="text-[#184a3a]" />
          Cooperative Announcements Broadcast
        </CardTitle>
        <CardDescription>
          Send official notices to Drivers, Passengers, Dispatchers, or all active accounts via real-time notification stream.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSend} className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <Label>Announcement Title</Label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Holiday Operating Hours / Storm Advisory"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label>Target Audience</Label>
              <select
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold"
              >
                <option value="all">All Users</option>
                <option value="driver">Drivers Only</option>
                <option value="passenger">Passengers Only</option>
                <option value="dispatch">Dispatchers Only</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Priority Tone</Label>
              <select
                value={type}
                onChange={e => setType(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-white px-2.5 text-xs font-bold"
              >
                <option value="info">Information</option>
                <option value="success">Good News / Promo</option>
                <option value="alert">Urgent Advisory</option>
              </select>
            </div>
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label>Message</Label>
            <textarea
              rows={2}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Write official cooperative announcement..."
              className="w-full rounded-xl border border-input bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-950/15"
              required
            />
          </div>
          <div className="flex justify-end md:col-span-2">
            <Button type="submit" disabled={busy} className="gap-1.5 rounded-xl text-xs font-bold">
              <Send size={13} />
              {busy ? 'Broadcasting...' : 'Broadcast Announcement'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
