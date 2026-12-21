import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const NOTE_TONE_MAP = {
  emerald: 'text-emerald-600',
  sky: 'text-zinc-500',
  amber: 'text-amber-600',
  rose: 'text-rose-600',
};

/**
 * Minimalist shadcn-inspired KPI metric card:
 * 1px zinc border, muted label + subtle right icon, bold tabular number, semantic trend/note.
 */
export interface PortalStatCardProps {
  icon?: any;
  label: React.ReactNode;
  value: React.ReactNode;
  note?: React.ReactNode;
  tone?: string;
  warn?: boolean;
  onClick?: () => void;
  actionLabel?: string;
  active?: boolean;
  className?: string;
}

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
}: PortalStatCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group relative flex flex-col justify-between rounded-xl border bg-white p-5 text-left transition-colors',
        active
          ? 'border-zinc-950 ring-1 ring-zinc-950'
          : 'border-zinc-200',
        onClick && 'cursor-pointer hover:border-zinc-400',
        className,
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-zinc-500">{label}</span>
          {Icon ? (
            <Icon size={16} strokeWidth={1.75} className="shrink-0 text-zinc-400 transition-colors group-hover:text-zinc-700" />
          ) : warn ? (
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
          ) : null}
        </div>
        <div className="mt-2.5 text-2xl font-bold tracking-[-0.03em] text-zinc-950 tabular-nums sm:text-[28px]">
          {value}
        </div>
      </div>

      {(note || actionLabel) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className={cn('truncate font-medium', NOTE_TONE_MAP[tone] || 'text-zinc-500')}>
            {note}
          </span>
          {actionLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-zinc-700 transition group-hover:translate-x-0.5 group-hover:text-zinc-950">
              {actionLabel} <ArrowRight size={11} />
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}
