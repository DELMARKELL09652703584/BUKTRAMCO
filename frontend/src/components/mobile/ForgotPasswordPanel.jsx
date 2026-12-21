import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input, PasswordInput } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';

/**
 * Shared 2-step 6-digit Forgot Password recovery flow used by both Mobile Sign In
 * (Passenger / Driver) and Web Portals (Admin / Dispatch).
 */
export default function ForgotPasswordPanel({ initialEmail = '', onBackToLogin, onCompleted }) {
  const { requestPasswordReset, resetPasswordWithCode } = useApp();
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pilotCode, setPilotCode] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRequestCode(e) {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      setPilotCode(res?.resetCode || '');
      setDeliveryMode(res?.delivery || '');
      setInfoMessage(res?.message || 'Verification code generated.');
      setStep(res?.delivery === 'admin-assisted' ? 'assisted' : 'reset');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPasswordWithCode({ email, code, newPassword });
      setInfoMessage(res?.message || 'Password updated! You can now sign in.');
      setStep('done');
      onCompleted?.(email);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_8px_24px_-8px_rgba(11,31,58,0.08)] sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2563eb]">
            <KeyRound size={13} />
            Account Recovery
          </div>
          <h3 className="mt-1 text-base font-extrabold text-[#0b1f3a]">Reset Password</h3>
          <p className="mt-0.5 text-[11.5px] text-[#64748b]">
            {step === 'request' && 'Enter your registered BUKTRAMCO email to receive a 6-digit verification code.'}
            {step === 'assisted' && 'Recovery request logged. Contact your BUKTRAMCO System Admin to reset your password or enter a code if issued.'}
            {step === 'reset' && (deliveryMode === 'email'
              ? 'Check your registered email inbox for your 6-digit code and enter a new password.'
              : 'Enter your 6-digit verification code and choose a new password.')}
            {step === 'done' && 'Your password has been updated securely.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-[11px] font-bold text-[#2563eb] hover:bg-[#eff6ff] cursor-pointer"
        >
          <ArrowLeft size={12} />
          Back
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {errorMessage}
        </div>
      )}

      {infoMessage && (
        <div className="rounded-xl border border-blue-200 bg-[#eff6ff] px-3 py-2 text-xs font-semibold text-[#2563eb]">
          {infoMessage}
        </div>
      )}

      {pilotCode && step === 'reset' && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <div>
            <span className="font-bold">Verification Code:</span>{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-extrabold tracking-widest text-[#0b1f3a]">{pilotCode}</code>
          </div>
          <button
            type="button"
            onClick={() => setCode(pilotCode)}
            className="rounded-lg bg-amber-600 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            Fill Code
          </button>
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={handleRequestCode} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email" className="text-xs font-bold text-[#334155]">Registered Email</Label>
            <div className="relative">
              <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@buktramco.ph"
                className="pl-9"
                required
              />
            </div>
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl font-bold">
            {busy ? 'Requesting Code...' : 'Send Verification Code'}
          </Button>
        </form>
      )}

      {step === 'assisted' && (
        <div className="space-y-2.5 pt-1">
          <Button type="button" onClick={onBackToLogin} className="h-10.5 w-full rounded-xl font-bold">
            Return to Sign In
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep('reset')}
            className="h-10 w-full rounded-xl border-[#e2e8f0] text-xs font-bold text-[#2563eb]"
          >
            I Already Have a 6-Digit Recovery Code
          </Button>
        </div>
      )}

      {step === 'reset' && (
        <form onSubmit={handleResetSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="reset-code" className="text-xs font-bold text-[#334155]">6-Digit Verification Code</Label>
            <Input
              id="reset-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="e.g. 482910"
              className="tracking-[0.2em] font-bold"
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="reset-new-pass" className="text-xs font-bold text-[#334155]">New Password (min. 8 chars)</Label>
            <PasswordInput
              id="reset-new-pass"
              minLength={8} maxLength={128}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              required
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="reset-confirm-pass" className="text-xs font-bold text-[#334155]">Confirm New Password</Label>
            <PasswordInput
              id="reset-confirm-pass"
              minLength={8} maxLength={128}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              required
            />
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl font-bold">
            {busy ? 'Resetting Password...' : 'Update Password'}
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={22} />
          </div>
          <Button type="button" onClick={onBackToLogin} className="h-10.5 w-full rounded-xl font-bold">
            Return to Sign In
          </Button>
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[10.5px] text-slate-500">
        <ShieldCheck size={12} className="text-[#2563eb]" />
        <span>Single-use encrypted reset token valid for 10 minutes</span>
      </div>
    </div>
  );
}
