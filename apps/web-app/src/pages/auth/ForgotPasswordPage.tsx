import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { useApp } from '@/app/context';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input, PasswordInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPanel({
  initialEmail = '',
  onBackToLogin,
  onCompleted,
}: {
  initialEmail?: string;
  onBackToLogin: () => void;
  onCompleted?: (email: string) => void;
}) {
  const { requestPasswordReset, resetPasswordWithCode } = useApp();
  const [step, setStep] = useState<'request' | 'assisted' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pilotCode, setPilotCode] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRequestCode(e: React.FormEvent) {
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
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to request verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage('');
    if (newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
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
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Button
          type="button"
          variant="ghost"
          onClick={onBackToLogin}
          className="-ml-2 mb-2 h-8 gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft size={14} />
          <span>Back to sign in</span>
        </Button>

        <div className="space-y-1">
          <h2 className="text-[26px] font-bold tracking-[-0.02em] text-foreground">
            Reset password
          </h2>
          <p className="text-sm text-muted-foreground">
            {step === 'request' && 'Enter your registered staff email to receive a 6-digit verification code.'}
            {step === 'assisted' && 'Recovery request logged. Contact your BUKTRAMCO administrator or enter a code if issued.'}
            {step === 'reset' && (deliveryMode === 'email'
              ? 'Check your email inbox for the 6-digit code and enter a new password.'
              : 'Enter your 6-digit verification code and choose a new password.')}
            {step === 'done' && 'Your password has been updated. You can now sign in.'}
          </p>
        </div>
      </div>

      {errorMessage && (
        <Alert variant="destructive" className="auth-error-shake items-center py-2.5">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <AlertDescription className="text-xs font-medium">{errorMessage}</AlertDescription>
        </Alert>
      )}

      {infoMessage && (
        <Alert variant="mint" className="items-center py-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <AlertDescription className="text-xs font-medium">{infoMessage}</AlertDescription>
        </Alert>
      )}

      {pilotCode && step === 'reset' && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
          <div>
            <span className="font-medium">Code:</span>{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-bold tracking-widest text-slate-900">{pilotCode}</code>
          </div>
          <button
            type="button"
            onClick={() => setCode(pilotCode)}
            className="rounded-md bg-amber-600 px-2.5 py-1 text-[12px] font-medium text-white hover:bg-amber-700 cursor-pointer"
          >
            Fill code
          </button>
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email" className="text-xs font-semibold text-foreground">
              Email Address
            </Label>
            <Input
              id="forgot-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="e.g., admin@buktramco.ph"
              autoComplete="email"
              className="h-11 rounded-xl border-input bg-white px-3.5 text-sm transition-colors hover:border-primary/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="h-11 w-full gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition hover:bg-[#1f51cf] active:scale-[0.99]"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Sending code...</span>
              </>
            ) : (
              <span>Send Verification Code</span>
            )}
          </Button>
        </form>
      )}

      {step === 'assisted' && (
        <div className="mt-6 space-y-2.5">
          <Button
            type="button"
            onClick={onBackToLogin}
            className="h-11 w-full rounded-lg bg-[#2c63ea] text-[14.5px] font-medium text-white hover:bg-[#1f51cf]"
          >
            Return to sign in
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep('reset')}
            className="h-11 w-full rounded-lg border-slate-200 text-[14px] font-medium text-slate-700 hover:border-[#2c63ea]/60 hover:text-[#2c63ea]"
          >
            I already have a 6-digit code
          </Button>
        </div>
      )}

      {step === 'reset' && (
        <form onSubmit={handleResetSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-code" className="text-[13px] font-medium text-slate-700">
              6-digit verification code
            </Label>
            <Input
              id="reset-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="482910"
              className="h-11 rounded-lg border-slate-200 bg-white px-3.5 text-[14px] font-semibold tracking-[0.2em] text-slate-900 transition-colors hover:border-[#2c63ea]/60 focus-visible:border-[#2c63ea] focus-visible:ring-2 focus-visible:ring-[#2c63ea]/15"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reset-new-pass" className="text-[13px] font-medium text-slate-700">
              New password
            </Label>
            <PasswordInput
              id="reset-new-pass"
              minLength={6}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="h-11 rounded-lg border-slate-200 bg-white text-[14px] transition-colors hover:border-[#2c63ea]/60 focus-within:border-[#2c63ea] focus-within:ring-2 focus-within:ring-[#2c63ea]/15"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm-pass" className="text-[13px] font-medium text-slate-700">
              Confirm new password
            </Label>
            <PasswordInput
              id="reset-confirm-pass"
              minLength={6}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              className="h-11 rounded-lg border-slate-200 bg-white text-[14px] transition-colors hover:border-[#2c63ea]/60 focus-within:border-[#2c63ea] focus-within:ring-2 focus-within:ring-[#2c63ea]/15"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="h-11 w-full gap-2 rounded-lg bg-[#2c63ea] text-[14.5px] font-medium text-white transition-colors hover:bg-[#1f51cf] active:scale-[0.99]"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Updating password...</span>
              </>
            ) : (
              <span>Update password</span>
            )}
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="mt-6 space-y-4 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={22} />
          </div>
          <Button
            type="button"
            onClick={onBackToLogin}
            className="h-11 w-full rounded-lg bg-[#2c63ea] text-[14.5px] font-medium text-white hover:bg-[#1f51cf]"
          >
            Return to sign in
          </Button>
        </div>
      )}

      <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[12.5px] text-slate-400">
        Single-use reset code valid for 10 minutes
      </p>
    </div>
  );
}
