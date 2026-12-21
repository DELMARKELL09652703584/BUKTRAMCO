import React from 'react';
import { Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/**
 * Unified searchable text input with clear button for all Admin tables and lists.
 */
export function AdminSearchInput({ value, onChange, placeholder = 'Search...', className, 'aria-label': ariaLabel }: { value: string; onChange: (value: string) => void; placeholder?: string; className?: string; 'aria-label'?: string }) {
  return (
    <div className={cn('group relative w-full sm:w-64', className)}>
      <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-hover:text-[#2c63ea] group-focus-within:text-[#2c63ea]" />
      <Input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="h-9.5 w-full rounded-xl border-slate-200 bg-white pl-9 pr-8 text-[13px] font-medium text-[#0b1f3a] transition-colors hover:border-[#2c63ea]/60 focus-visible:border-[#2c63ea] focus-visible:ring-2 focus-visible:ring-[#2c63ea]/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0b1f3a] cursor-pointer"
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
export const AdminSelect = React.forwardRef<any, any>(({ className, children, ...props }, ref) => (
  <Select ref={ref} className={className} {...props}>
    {children}
  </Select>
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
}: {
  icon?: any;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#2c63ea]">
        <Icon size={20} />
      </div>
      <div className="mt-3 text-sm font-bold text-[#0b1f3a]">{title}</div>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">{description}</p>
      {actionLabel && onAction && (
        <Button type="button" size="sm" variant="outline" onClick={onAction} className="mt-4 rounded-xl font-semibold">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
