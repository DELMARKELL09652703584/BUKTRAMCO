import React from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { Label } from '@/components/ui/label.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Icon-prefixed rounded input field with subtle focus glow and optional password toggle.
 */
export function AuthField({
  id,
  label,
  hint = '',
  icon: Icon,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  minLength,
  autoComplete,
}) {
  const [showPassword, setShowPassword] = React.useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold text-slate-700">
          {label}
        </Label>
        {hint && (
          <span className="text-[11px] font-medium text-slate-500">{hint}</span>
        )}
      </div>
      <div className="group flex h-11.5 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 transition-all focus-within:border-[#2563eb] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563eb]/15">
        {Icon && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-focus-within:bg-[#eff6ff] group-focus-within:text-[#2563eb]">
            <Icon size={15} />
          </span>
        )}
        <input
          id={id}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          className="h-full min-w-0 flex-1 bg-transparent px-1 text-[13.5px] font-medium text-[#0b1f3a] placeholder:text-slate-400 focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(v => !v)}
            className="mr-0.5 shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0b1f3a] cursor-pointer"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Branded navy/blue RA 10173 privacy consent checkbox replacing default browser styling.
 */
export function PrivacyConsentCheck({ id, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border p-3 text-[11px] leading-relaxed transition cursor-pointer',
        checked
          ? 'border-blue-200 bg-[#eff6ff] text-[#0b1f3a]'
          : 'border-slate-200 bg-slate-50 text-slate-600',
      )}
    >
      <span className="relative mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          required
          className="peer absolute inset-0 h-4.5 w-4.5 cursor-pointer opacity-0"
        />
        <span className={cn(
          'flex h-4.5 w-4.5 items-center justify-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563eb]/40',
          checked ? 'border-[#2563eb] bg-[#2563eb]' : 'border-slate-300 bg-white',
        )}>
          {checked && <Check size={11} strokeWidth={3} className="text-white" />}
        </span>
      </span>
      <span>
        I agree to limited trip and contact data processing under the{' '}
        <strong className="font-bold text-[#1d4ed8]">RA 10173 Data Privacy Act</strong>.
      </span>
    </label>
  );
}
