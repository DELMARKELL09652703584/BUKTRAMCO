import React from 'react';
import { Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Unified searchable text input with clear button for all Admin tables and lists.
 */
export function AdminSearchInput({ value, onChange, placeholder = 'Search...', className, 'aria-label': ariaLabel }) {
  return (
    <div className={cn('relative w-full sm:w-64', className)}>
      <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6e8f85]" />
      <Input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="h-9.5 w-full rounded-xl border-[#d2e2db] bg-white pl-9 pr-8 text-[13px] font-medium text-[#12332c]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#6e8f85] transition hover:bg-[#e6f3ed] hover:text-[#184a3a] cursor-pointer"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

/**
 * Consistent styled native select element across Admin forms and table toolbars.
 */
export const AdminSelect = React.forwardRef(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-9.5 rounded-xl border border-[#d2e2db] bg-white px-3 text-[12.5px] font-semibold text-[#133b30] shadow-xs transition focus:border-[#184a3a] focus:outline-none focus:ring-2 focus:ring-[#184a3a]/15 disabled:cursor-not-allowed disabled:bg-[#f5f8f7] disabled:opacity-65 cursor-pointer',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
AdminSelect.displayName = 'AdminSelect';

/**
 * Clean centered empty state with icon, guidance text, and optional reset action.
 */
export function AdminEmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Nothing matches your current view or filters.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d5e5de] bg-[#f9fcfb] px-4 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eaf5ef] text-[#184a3a]">
        <Icon size={20} />
      </div>
      <div className="mt-3 text-sm font-bold text-[#112c26]">{title}</div>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#5f7e75]">{description}</p>
      {actionLabel && onAction && (
        <Button type="button" size="sm" variant="outline" onClick={onAction} className="mt-4 rounded-xl font-bold">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
