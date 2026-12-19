import React from 'react';
import { Navigation } from 'lucide-react';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Responsive mobile viewport container for Passenger and Driver apps.
 * Full-bleed native canvas on mobile devices and clean centered app card on wider displays.
 */
export default function MobileShell({
  brandSubtitle,
  headerRight,
  showHeader = true,
  tabs = [],
  activeTab,
  onTabChange,
  children,
}) {
  return (
    <div className="mx-auto flex w-full min-h-0 flex-1 flex-col justify-start px-0 py-0 sm:min-h-[100dvh] sm:items-center sm:justify-center sm:bg-slate-100/80 sm:px-4 sm:py-6">
      <div className="flex w-full min-h-0 flex-1 flex-col sm:flex-none sm:max-w-[440px]">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-50 sm:h-[min(820px,calc(100dvh-48px))] sm:min-h-[620px] sm:flex-none sm:rounded-3xl sm:border sm:border-slate-200/90 sm:bg-slate-50 sm:shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16)]">
          {showHeader && (
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pt-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] text-white shadow-xs">
                  <Navigation size={15} strokeWidth={2.2} />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[13.5px] font-bold tracking-tight text-[#0b1f3a]">
                    BUKTRAMCO
                  </div>
                  {brandSubtitle && (
                    <div className="truncate text-[10.5px] font-medium text-slate-500">
                      {brandSubtitle}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <UpdateAppCard variant="icon" />
                {headerRight}
              </div>
            </header>
          )}

          <UpdateAppCard variant="banner" />

          <div className="mobile-scroll flex-1 overflow-y-auto px-4 pt-3.5 pb-6">
            {children}
          </div>

          {tabs.length > 0 && (
            <nav
              aria-label="Mobile navigation"
              className="shrink-0 border-t border-slate-200/80 bg-white px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5 sm:px-3 sm:pb-2"
            >
              <div
                className="grid gap-1"
                style={{ gridTemplateColumns: `repeat(${Math.max(1, tabs.length)}, minmax(0, 1fr))` }}
              >
                {tabs.map(item => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onTabChange(item.id)}
                      className={cn(
                        'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30',
                        active ? 'text-[#2563eb]' : 'text-slate-500 hover:text-[#0b1f3a]',
                      )}
                    >
                      <span
                        className={cn(
                          'relative flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                          active ? 'bg-[#eff6ff] text-[#2563eb]' : 'bg-transparent',
                        )}
                      >
                        <Icon size={18} strokeWidth={active ? 2.25 : 1.85} />
                        {item.badge > 0 && (
                          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9.5px] font-bold text-white ring-2 ring-white tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </span>
                      <span className={cn(active && 'font-semibold')}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
