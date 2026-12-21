import React, { useState } from 'react';
import { ChevronDown, ChevronUp, KeyRound } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

/**
 * Self-service Change Password card embedded inside Passenger Account
 * and Driver Profile screens.
 */
export default function ChangePasswordCard({ defaultOpen = false }) {
  const { changePassword } = useApp();
  const [open, setOpen] = useState(defaultOpen);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    if (newPassword.length < 8) {
      setStatus({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setStatus({ type: 'ok', text: res?.message || 'Password updated.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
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
            <KeyRound size={15} />
          </div>
          <div>
            <div className="font-bold text-[#0b1f3a]">Change Account Password</div>
            <div className="text-[11px] text-slate-500">Update your sign-in credentials anytime</div>
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5">
          {status.text && (
            <div
              className={
                status.type === 'error'
                  ? 'rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700'
                  : 'rounded-xl border border-blue-200 bg-[#eff6ff] px-3 py-2 text-[11px] font-semibold text-[#2563eb]'
              }
            >
              {status.text}
            </div>
          )}
          <div>
            <Label htmlFor="chg-cur-pass" className="text-[10.5px] font-bold text-[#64748b]">Current Password</Label>
            <Input
              id="chg-cur-pass"
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="mt-1 h-9.5 rounded-lg border-slate-200 bg-slate-50/70 text-xs focus:bg-white"
              required
            />
          </div>
          <div>
            <Label htmlFor="chg-new-pass" className="text-[10.5px] font-bold text-[#64748b]">New Password (min. 8 characters)</Label>
            <Input
              id="chg-new-pass"
              type="password"
              minLength={8} maxLength={128}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="mt-1 h-9.5 rounded-lg border-slate-200 bg-slate-50/70 text-xs focus:bg-white"
              required
            />
          </div>
          <div>
            <Label htmlFor="chg-confirm-pass" className="text-[10.5px] font-bold text-[#64748b]">Confirm New Password</Label>
            <Input
              id="chg-confirm-pass"
              type="password"
              minLength={8} maxLength={128}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="mt-1 h-9.5 rounded-lg border-slate-200 bg-slate-50/70 text-xs focus:bg-white"
              required
            />
          </div>
          <Button type="submit" size="sm" disabled={busy} className="h-9.5 w-full rounded-lg bg-[#2563eb] text-xs font-bold text-white hover:bg-[#1d4ed8]">
            {busy ? 'Updating Password...' : 'Save New Password'}
          </Button>
        </form>
      )}
    </div>
  );
}
