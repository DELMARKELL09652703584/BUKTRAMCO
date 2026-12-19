import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const TONE_MAP = {
  emerald: 'bg-emerald-50 text-[#0f523e] ring-1 ring-emerald-200/60',
  sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/60',
  amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/60',
};

const VALUE_TONE_MAP = {
  emerald: 'text-slate-900',
  sky: 'text-slate-900',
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
        'group relative flex flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all sm:p-5',
        active
          ? 'border-[#0f523e] ring-2 ring-[#0f523e]/15'
          : 'border-slate-200/90',
        onClick && 'cursor-pointer hover:border-[#0f523e]/40 hover:shadow-[0_6px_18px_-6px_rgba(15,23,42,0.08)]',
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
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0f523e] transition group-hover:translate-x-0.5">
              {actionLabel} <ArrowRight size={11} />
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}
