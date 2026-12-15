import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const TONE_MAP = {
  emerald: 'bg-[#e7f5ee] text-[#184a3a] ring-1 ring-emerald-950/[0.05]',
  sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-900/[0.06]',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-900/[0.06]',
  rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-900/[0.06]',
};

const VALUE_TONE_MAP = {
  emerald: 'text-[#0f2922]',
  sky: 'text-sky-900',
  amber: 'text-amber-800',
  rose: 'text-rose-800',
};

/**
 * Consistent executive KPI metric card used across Super Admin, Admin,
 * Finance, and Dispatch dashboards, with optional drill-down click action.
 */
export default function PortalStatCard({
  icon: Icon,
  label,
  value,
  note,
  tone = 'emerald',
  warn = false,
  onClick,
  actionLabel,
  active = false,
  className,
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group relative flex flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,42,36,0.04),0_8px_20px_-12px_rgba(15,42,36,0.1)] transition-all sm:p-5',
        active
          ? 'border-[#184a3a] ring-2 ring-[#184a3a]/15'
          : 'border-emerald-950/[0.08]',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:border-[#184a3a]/30 hover:shadow-[0_10px_26px_-12px_rgba(24,74,58,0.2)]',
        className,
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[12.5px] font-bold text-[#527067]">{label}</span>
          {Icon ? (
            <span className={cn('flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105', TONE_MAP[tone] || TONE_MAP.emerald)}>
              <Icon size={17} />
            </span>
          ) : warn ? (
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 ring-4 ring-amber-100" />
          ) : null}
        </div>
        <div className={cn('mt-2.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-[28px]', VALUE_TONE_MAP[tone] || VALUE_TONE_MAP.emerald)}>
          {value}
        </div>
      </div>
      {(note || actionLabel) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs font-medium text-[#64827a]">
          <span className="truncate">{note}</span>
          {actionLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#184a3a] opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
              {actionLabel} <ArrowRight size={11} />
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}
