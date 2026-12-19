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
export default function ChangePasswordCard() {
  const { changePassword } = useApp();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    if (newPassword.length < 6) {
      setStatus({ type: 'error', text: 'New password must be at least 6 characters.' });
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
    <div className="rounded-2xl border border-emerald-950/[0.07] bg-white p-4 text-xs shadow-xs">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ebf6f1] text-[#184a3a]">
            <KeyRound size={15} />
          </div>
          <div>
            <div className="font-extrabold text-[#12332c]">Change Account Password</div>
            <div className="text-[10.5px] text-[#6d8c83]">Update your sign-in credentials anytime</div>
          </div>
        </div>
        {open ? <ChevronUp size={16} className="text-[#5d7e74]" /> : <ChevronDown size={16} className="text-[#5d7e74]" />}
      </button>

      {open && (
        <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5 border-t border-emerald-950/[0.06] pt-3.5">
          {status.text && (
            <div
              className={
                status.type === 'error'
                  ? 'rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700'
                  : 'rounded-xl border border-emerald-200 bg-[#effaf4] px-3 py-2 text-[11px] font-semibold text-[#144736]'
              }
            >
              {status.text}
            </div>
          )}
          <div>
            <Label htmlFor="chg-cur-pass" className="text-[10.5px] font-bold text-[#527369]">Current Password</Label>
            <Input
              id="chg-cur-pass"
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="mt-1 h-9 text-xs"
              required
            />
          </div>
          <div>
            <Label htmlFor="chg-new-pass" className="text-[10.5px] font-bold text-[#527369]">New Password (min. 6 characters)</Label>
            <Input
              id="chg-new-pass"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="mt-1 h-9 text-xs"
              required
            />
          </div>
          <div>
            <Label htmlFor="chg-confirm-pass" className="text-[10.5px] font-bold text-[#527369]">Confirm New Password</Label>
            <Input
              id="chg-confirm-pass"
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="mt-1 h-9 text-xs"
              required
            />
          </div>
          <Button type="submit" size="sm" disabled={busy} className="h-9 w-full rounded-xl text-xs font-bold">
            {busy ? 'Updating Password...' : 'Save New Password'}
          </Button>
        </form>
      )}
    </div>
  );
}
