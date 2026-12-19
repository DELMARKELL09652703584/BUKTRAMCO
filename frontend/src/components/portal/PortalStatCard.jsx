import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const TONE_MAP = {
  emerald: 'bg-[#eff6ff] text-[#2563eb] ring-1 ring-blue-200/60',
  sky: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/60',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/60',
};

const VALUE_TONE_MAP = {
  emerald: 'text-[#0b1f3a]',
  sky: 'text-[#0b1f3a]',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
};

/**
 * Executive KPI metric card designed for fast glanceable scanning.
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
        'group relative flex flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(11,31,58,0.04),0_8px_24px_-14px_rgba(11,31,58,0.08)] transition-all sm:p-5',
        active
          ? 'border-[#2563eb] ring-2 ring-[#2563eb]/15'
          : 'border-slate-200/90',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:border-[#2563eb]/45 hover:shadow-[0_10px_24px_-10px_rgba(37,99,235,0.16)]',
        className,
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-slate-500">{label}</span>
          {Icon ? (
            <span className={cn('flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105', TONE_MAP[tone] || TONE_MAP.emerald)}>
              <Icon size={16} />
            </span>
          ) : warn ? (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 ring-4 ring-amber-100" />
          ) : null}
        </div>
        <div className={cn('mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-[26px]', VALUE_TONE_MAP[tone] || VALUE_TONE_MAP.emerald)}>
          {value}
        </div>
      </div>
      {(note || actionLabel) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{note}</span>
          {actionLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#2563eb] transition group-hover:translate-x-0.5">
              {actionLabel} <ArrowRight size={11} />
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}
