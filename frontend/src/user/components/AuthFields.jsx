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
        <Label htmlFor={id} className="text-[11.5px] font-bold tracking-tight text-[#2e5248]">
          {label}
        </Label>
        {hint && (
          <span className="text-[10.5px] font-semibold text-[#5a8578]">{hint}</span>
        )}
      </div>
      <div className="group flex h-11 items-center gap-2.5 rounded-xl border border-[#d6e5de] bg-[#f7faf9] px-3 transition-all focus-within:border-[#184a3a] focus-within:bg-white focus-within:ring-3 focus-within:ring-emerald-950/10">
        {Icon && (
          <Icon
            size={16}
            className="shrink-0 text-[#6e8f85] transition-colors group-focus-within:text-[#184a3a]"
          />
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
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#102924] placeholder:text-[#8ea9a0] focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(v => !v)}
            className="shrink-0 rounded-lg p-1 text-[#6e8f85] transition hover:bg-[#e8f2ee] hover:text-[#184a3a] cursor-pointer"
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Branded emerald RA 10173 privacy consent checkbox replacing default browser styling.
 */
export function PrivacyConsentCheck({ id, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border p-3 text-[11px] leading-relaxed transition cursor-pointer',
        checked
          ? 'border-[#b9dacb] bg-[#f1f9f5] text-[#224d41]'
          : 'border-[#dfe9e4] bg-[#f8fbfa] text-[#527369]',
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
          'flex h-4.5 w-4.5 items-center justify-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#184a3a]/40',
          checked ? 'border-[#184a3a] bg-[#184a3a]' : 'border-[#96beb0] bg-white',
        )}>
          {checked && <Check size={11} strokeWidth={3} className="text-white" />}
        </span>
      </span>
      <span>
        I agree to limited trip and contact data processing under the{' '}
        <strong className="font-bold text-[#144736]">RA 10173 Data Privacy Act</strong>.
      </span>
    </label>
  );
}
