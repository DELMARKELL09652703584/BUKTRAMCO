import React from 'react';
import { cn } from '@/lib/utils.js';

/**
 * Shared two-column desktop portal layout used by Super Admin and Admin Website.
 * Renders a sticky grouped sidebar navigation rail, responsive mobile quick bar,
 * and a clean elevated page header card above the main content workspace.
 */
export default function PortalShell({
  portalEyebrow,
  portalTitle,
  groups = [],
  activeId,
  onSelect,
  pageEyebrow,
  pageTitle,
  pageSubtitle,
  headerRight,
  children,
}) {
  const flatItems = groups.flatMap(g => g.items);

  return (
    <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-5 sm:px-6">
      {/* Sticky Desktop Navigation Rail */}
      <aside className="hidden w-[252px] shrink-0 lg:block">
        <div className="sticky top-20 rounded-2xl border border-emerald-950/[0.08] bg-white p-3.5 shadow-[0_2px_12px_-3px_rgba(15,42,42,0.06)]">
          <div className="mb-4 border-b border-[#edf3f0] px-2 pb-3">
            <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">{portalEyebrow}</div>
            <div className="mt-1 text-[17px] font-extrabold capitalize tracking-tight text-[#102924]">{portalTitle}</div>
          </div>

          <div className="space-y-4">
            {groups.map(group => {
              if (!group.items?.length) return null;
              return (
                <div key={group.label}>
                  <div className="px-2.5 pb-1.5 text-[10px] font-extrabold tracking-[0.16em] text-[#7c9990]">
                    {group.label}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const active = activeId === item.id;
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => onSelect(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                            active
                              ? 'bg-[#184a3a] text-white shadow-xs'
                              : 'text-[#3f645b] hover:bg-[#eff7f3] hover:text-[#144736]',
                          )}
                        >
                          <Icon size={15} className={cn('shrink-0', active ? 'text-emerald-200' : 'text-[#5f857a] group-hover:text-[#184a3a]')} />
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge > 0 && (
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums',
                                active ? 'bg-white/20 text-white' : 'bg-[#e3f3ec] text-[#144736]',
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Mobile & Tablet Horizontal Navigation Pills */}
        <div className="mobile-scroll flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {flatItems.map(item => {
            const Icon = item.icon;
            const active = activeId === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer',
                  active
                    ? 'bg-[#184a3a] text-white shadow-xs'
                    : 'border border-emerald-950/[0.08] bg-white text-[#486c63] hover:bg-[#eff7f3]',
                )}
              >
                <Icon size={13} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Clean Elevated Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-[0_2px_12px_-3px_rgba(15,42,42,0.05)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f4ee] px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.14em] text-[#144736]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              {pageEyebrow}
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#102924] sm:text-[28px]">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="mt-1 text-xs text-[#607f76] sm:text-sm">
                {pageSubtitle}
              </p>
            )}
          </div>
          {headerRight && (
            <div className="flex flex-wrap items-center gap-2.5">{headerRight}</div>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}
