import React from 'react';
import { cn } from '@/lib/utils.js';

const TONE_MAP = {
  emerald: 'bg-[#e7f5ee] text-[#184a3a]',
  sky: 'bg-sky-50 text-sky-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
};

const VALUE_TONE_MAP = {
  emerald: 'text-[#112c26]',
  sky: 'text-sky-800',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
};

/**
 * Consistent executive KPI metric card used across Super Admin, Admin,
 * Finance, and Dispatch dashboards.
 */
export default function PortalStatCard({
  icon: Icon,
  label,
  value,
  note,
  tone = 'emerald',
  warn = false,
  className,
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-[0_2px_12px_-3px_rgba(15,42,42,0.06)] sm:p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-bold text-[#5d7c73]">{label}</span>
        {Icon ? (
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', TONE_MAP[tone] || TONE_MAP.emerald)}>
            <Icon size={17} />
          </span>
        ) : warn ? (
          <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 ring-4 ring-amber-100" />
        ) : null}
      </div>
      <div className={cn('mt-2.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-[30px]', VALUE_TONE_MAP[tone] || VALUE_TONE_MAP.emerald)}>
        {value}
      </div>
      {note && (
        <div className="mt-1.5 text-xs font-medium text-[#6c8a81]">{note}</div>
      )}
    </div>
  );
}
