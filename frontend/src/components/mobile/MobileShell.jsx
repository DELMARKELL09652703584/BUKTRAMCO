import React from 'react';
import { Battery, BatteryCharging, Navigation, Wifi } from 'lucide-react';
import UpdateAppCard from '@/components/mobile/UpdateAppCard.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Shared smartphone viewport shell for Passenger and Driver apps.
 * Renders full-screen edge-to-edge on actual phones (< 640px) and preserves
 * the centered 430px obsidian phone device frame on laptops and desktops.
 */
export default function MobileShell({
  brandSubtitle,
  headerRight,
  batteryPct = 100,
  charging = false,
  tabs = [],
  activeTab,
  onTabChange,
  children,
}) {
  return (
    <div className="mx-auto flex w-full min-h-0 flex-1 flex-col justify-start px-0 py-0 sm:flex-none sm:justify-center sm:px-3 sm:py-5">
      <div className="flex w-full min-h-0 flex-1 flex-col sm:flex-none sm:max-w-[430px]">
        {/* Edge-to-edge native viewport on phones; centered obsidian phone shell on laptops */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-none sm:rounded-[2.65rem] sm:bg-gradient-to-b sm:from-[#1a3830] sm:via-[#122a24] sm:to-[#0c1d19] sm:p-[9px] sm:shadow-[0_24px_56px_-14px_rgba(15,42,42,0.36),0_0_0_1px_rgba(255,255,255,0.12)_inset]">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f4f7f6] sm:h-[min(760px,calc(100dvh-110px))] sm:min-h-[600px] sm:flex-none sm:rounded-[2.1rem] sm:ring-1 sm:ring-black/10">
            {/* Simulated Smartphone Status Bar + Dynamic Island (laptop/desktop preview only) */}
            <div className="hidden shrink-0 items-center justify-between gap-2 bg-white px-5 pb-1.5 pt-3 text-[11px] font-bold tracking-tight text-[#122b25] sm:flex">
              <span className="flex-1 tabular-nums">9:41</span>
              <div
                aria-hidden="true"
                className="flex h-[20px] w-[92px] shrink-0 items-center justify-end rounded-full bg-[#0c1815] px-2 shadow-inner"
              >
                <span className="h-2 w-2 rounded-full bg-[#1a3e38] ring-1 ring-white/10" />
              </div>
              <div className="flex flex-1 items-center justify-end gap-1.5 tabular-nums text-[#193b33]">
                <span className="flex items-end gap-[1.5px]" aria-hidden="true">
                  <span className="h-1.5 w-[2px] rounded-full bg-current" />
                  <span className="h-2 w-[2px] rounded-full bg-current" />
                  <span className="h-2.5 w-[2px] rounded-full bg-current" />
                  <span className="h-3 w-[2px] rounded-full bg-current opacity-40" />
                </span>
                <Wifi size={12} strokeWidth={2.3} />
                <span className="inline-flex items-center gap-0.5 text-[10px]">
                  {charging ? (
                    <BatteryCharging size={14} className="text-emerald-600" />
                  ) : (
                    <Battery size={14} />
                  )}
                  <span>{batteryPct}%</span>
                </span>
              </div>
            </div>

            {/* Sticky App Header */}
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-950/[0.06] bg-white/95 px-4 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] backdrop-blur-md sm:pb-2.5 sm:pt-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1b5643] to-[#11382c] text-white shadow-sm shadow-emerald-950/20">
                  <Navigation size={16} strokeWidth={2.2} />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[13px] font-extrabold tracking-[0.13em] text-[#102924]">
                    BUKTRAMCO
                  </div>
                  <div className="truncate text-[9.5px] font-semibold tracking-[0.09em] text-[#5c7c73]">
                    {brandSubtitle}
                  </div>
                </div>
              </div>
              {headerRight && (
                <div className="flex shrink-0 items-center gap-2">{headerRight}</div>
              )}
            </header>

            <UpdateAppCard variant="banner" />

            {/* Scrollable Mobile Viewport Canvas */}
            <div className="mobile-scroll flex-1 overflow-y-auto px-3.5 pt-3 pb-5 sm:px-4 sm:pt-3.5 sm:pb-6">
              {children}
            </div>

            {/* Sticky Bottom Tab Navigation */}
            {tabs.length > 0 && (
              <nav
                aria-label="Mobile navigation"
                className="shrink-0 border-t border-emerald-950/[0.08] bg-white/95 px-2 pb-[calc(0.45rem+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md sm:px-2.5 sm:pb-1.5"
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
                        'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10.5px] font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184a3a]/30',
                        active ? 'text-[#144736]' : 'text-[#738e87] hover:text-[#2a5449]',
                      )}
                    >
                      <span
                        className={cn(
                          'relative flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                          active ? 'bg-[#e3f3ec] text-[#144736]' : 'bg-transparent',
                        )}
                      >
                        <Icon size={17} strokeWidth={active ? 2.3 : 1.9} />
                        {item.badge > 0 && (
                          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </span>
                      <span className={cn(active && 'font-bold')}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div
                aria-hidden="true"
                className="mx-auto mt-1.5 hidden h-1 w-24 rounded-full bg-[#132d27]/15 sm:block"
              />
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
