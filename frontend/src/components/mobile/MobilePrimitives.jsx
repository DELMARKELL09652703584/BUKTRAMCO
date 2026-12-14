import React from 'react';
import { ArrowUpDown, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils.js';

/**
 * Displays a crisp vertical Origin -> Destination route block inside mobile cards.
 * Supports optional right-side action slot or swap button.
 */
export function RouteTimeline({ pickup, dropoff, compact = false, className }) {
  return (
    <div className={cn('relative flex flex-col gap-2.5 rounded-xl bg-[#f5f8f7] p-3', compact && 'gap-2 p-2.5', className)}>
      <div className="flex items-start gap-2.5">
        <div className="mt-1 flex flex-col items-center">
          <span className="flex h-3 w-3 items-center justify-center rounded-full bg-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          </span>
          <span className="my-1 h-4 w-[1.5px] border-l border-dashed border-[#aac7bc]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#6d8c83]">Pickup</div>
          <div className={cn('truncate font-semibold text-[#16362f]', compact ? 'text-[11.5px]' : 'text-xs')}>
            {pickup || 'Not specified'}
          </div>
        </div>
      </div>

      <div className="-mt-1.5 flex items-start gap-2.5">
        <div className="mt-0.5 flex w-3 justify-center text-amber-500">
          <MapPin size={13} fill="currentColor" className="text-amber-500" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#6d8c83]">Destination</div>
          <div className={cn('truncate font-semibold text-[#16362f]', compact ? 'text-[11.5px]' : 'text-xs')}>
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
  color = '#184a3a',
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
                    ? 'bg-[#1f7a5c] ring-2 ring-[#1f7a5c]/20'
                    : passed
                      ? 'bg-[#184a3a]'
                      : 'bg-[#e1ebe7]',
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
                active ? 'text-[#144736]' : passed ? 'text-[#4d7569]' : 'text-[#8ba69e]',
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
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d7e5df] bg-white text-[#184a3a] shadow-xs transition hover:bg-[#edf6f2] active:scale-95 disabled:opacity-40 cursor-pointer"
    >
      <ArrowUpDown size={13} />
    </button>
  );
}
