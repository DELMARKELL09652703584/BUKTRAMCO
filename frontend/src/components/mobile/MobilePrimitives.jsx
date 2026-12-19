import React from 'react';
import { ArrowLeft, ArrowUpDown, ChevronRight, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils.js';

/**
 * Displays a crisp vertical Origin -> Destination route block inside mobile cards.
 * Supports optional right-side action slot or swap button.
 */
export function RouteTimeline({ pickup, dropoff, compact = false, className }) {
  return (
    <div className={cn('relative flex flex-col gap-2.5 rounded-xl bg-slate-50 p-3', compact && 'gap-2 p-2.5', className)}>
      <div className="flex items-start gap-2.5">
        <div className="mt-1 flex flex-col items-center">
          <span className="flex h-3 w-3 items-center justify-center rounded-full bg-blue-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb]" />
          </span>
          <span className="my-1 h-4 w-[1.5px] border-l border-dashed border-slate-300" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-slate-400">Pickup</div>
          <div className={cn('truncate font-semibold text-[#0b1f3a]', compact ? 'text-[11.5px]' : 'text-xs')}>
            {pickup || 'Not specified'}
          </div>
        </div>
      </div>

      <div className="-mt-1.5 flex items-start gap-2.5">
        <div className="mt-0.5 flex w-3 justify-center text-amber-500">
          <MapPin size={13} fill="currentColor" className="text-amber-500" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-slate-400">Destination</div>
          <div className={cn('truncate font-semibold text-[#0b1f3a]', compact ? 'text-[11.5px]' : 'text-xs')}>
            {dropoff || 'Not specified'}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Displays a consistent initials avatar with optional online status ring.
 */
export function InitialsAvatar({
  name = 'User',
  color = '#2563eb',
  size = 'md',
  online,
  className,
}) {
  const initials = String(name || 'U')
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sizes = {
    sm: 'h-9 w-9 text-xs rounded-full',
    md: 'h-11 w-11 text-sm rounded-full',
    lg: 'h-13 w-13 text-base rounded-2xl',
  };

  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      <div
        className={cn(
          'flex items-center justify-center font-extrabold text-white shadow-xs ring-2 ring-white',
          sizes[size] || sizes.md,
        )}
        style={{ backgroundColor: color }}
      >
        {initials}
      </div>
      {typeof online === 'boolean' && (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white',
            online ? 'bg-emerald-500' : 'bg-slate-400',
          )}
        />
      )}
    </div>
  );
}

/**
 * Connected horizontal step progress indicator for live trip tracking.
 */
export function TripStepper({ steps, currentKey }) {
  const currentIndex = Math.max(0, steps.findIndex(s => s.key === currentKey));

  return (
    <div>
      <div className="flex items-center gap-1.5">
        {steps.map((step, idx) => {
          const passed = idx <= currentIndex;
          const active = idx === currentIndex;
          return (
            <div key={step.key} className="flex flex-1 items-center gap-1">
              <div
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-all',
                  active
                    ? 'bg-[#2563eb] ring-2 ring-[#2563eb]/20'
                    : passed
                      ? 'bg-[#0b1f3a]'
                      : 'bg-slate-200',
                )}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between gap-1 text-[8.5px] font-bold tracking-tight">
        {steps.map((step, idx) => {
          const active = idx === currentIndex;
          const passed = idx <= currentIndex;
          return (
            <span
              key={step.key}
              className={cn(
                'truncate',
                active ? 'text-[#2563eb]' : passed ? 'text-[#0b1f3a]' : 'text-slate-400',
              )}
            >
              {step.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Consistent compact swap button for pickup/dropoff location inputs.
 */
export function SwapRouteButton({ onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title="Swap pickup and destination"
      aria-label="Swap pickup and destination"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#2563eb] shadow-xs transition hover:bg-[#eff6ff] active:scale-95 disabled:opacity-40 cursor-pointer"
    >
      <ArrowUpDown size={13} />
    </button>
  );
}

/**
 * Shared settings hub menu item used across Passenger Account and Driver Profile.
 */
export function MobileMenuRow({
  icon: Icon,
  iconBg = 'bg-[#eff6ff] text-[#2563eb]',
  title,
  subtitle,
  badge,
  badgeTone = 'bg-slate-100 text-slate-600',
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/90 active:bg-slate-100/80 cursor-pointer"
    >
      <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconBg)}>
        <Icon size={17} strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-bold text-[#0b1f3a]">{title}</div>
        <div className="mt-0.5 truncate text-[11px] text-slate-500">{subtitle}</div>
      </div>
      {badge && (
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', badgeTone)}>
          {badge}
        </span>
      )}
      <ChevronRight size={16} className="shrink-0 text-slate-400" />
    </button>
  );
}

/**
 * Shared drill-down back header for secondary mobile settings views.
 */
export function MobileSubHeader({ parentLabel, title, onBack }) {
  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={onBack}
        aria-label={`Back to ${parentLabel}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b1f3a] shadow-2xs transition hover:bg-slate-50 cursor-pointer"
      >
        <ArrowLeft size={16} />
      </button>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-[#2563eb]">{parentLabel}</div>
        <h2 className="truncate font-sans text-[18px] font-bold tracking-tight text-[#0b1f3a]">
          {title}
        </h2>
      </div>
    </div>
  );
}
