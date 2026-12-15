import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils.js';

/**
 * Shared two-column portal layout with searchable sticky navigation rail,
 * responsive mobile navigation bar, and elevated page header with quick context.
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
  const [navQuery, setNavQuery] = React.useState('');
  const flatItems = groups.flatMap(g => g.items || []);
  const normalizedQuery = navQuery.trim().toLowerCase();

  const filteredGroups = groups
    .map(group => ({
      ...group,
      items: (group.items || []).filter(item =>
        !normalizedQuery
        || item.label.toLowerCase().includes(normalizedQuery)
        || group.label.toLowerCase().includes(normalizedQuery),
      ),
    }))
    .filter(group => group.items.length > 0);

  return (
    <div className="mx-auto flex max-w-[1620px] gap-6 px-4 py-5 sm:px-6">
      {/* Sticky Desktop Navigation Rail */}
      <aside className="hidden w-[272px] shrink-0 lg:block">
        <div className="sticky top-20 rounded-2xl border border-emerald-950/[0.08] bg-white p-3.5 shadow-[0_6px_22px_-6px_rgba(15,42,42,0.07)]">
          <div className="mb-3 border-b border-[#edf3f0] px-2 pb-3">
            <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#6b8b82]">{portalEyebrow}</div>
            <div className="mt-0.5 text-[17px] font-extrabold capitalize tracking-tight text-[#102924]">{portalTitle}</div>

            {/* Quick Sidebar Filter for First-Time Users */}
            <div className="mt-3 flex h-9 items-center gap-2 rounded-xl border border-[#dce8e2] bg-[#f7faf9] px-2.5 transition focus-within:border-[#184a3a] focus-within:bg-white">
              <Search size={13} className="shrink-0 text-[#6e8f85]" />
              <input
                type="text"
                value={navQuery}
                onChange={e => setNavQuery(e.target.value)}
                placeholder="Search pages..."
                aria-label="Filter navigation pages"
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#102924] placeholder:text-[#8ea9a0] focus:outline-none"
              />
              {navQuery && (
                <button
                  type="button"
                  onClick={() => setNavQuery('')}
                  aria-label="Clear menu filter"
                  className="rounded-md p-0.5 text-[#6e8f85] hover:bg-[#e5f2ec] hover:text-[#184a3a] cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[calc(100vh-230px)] space-y-4 overflow-y-auto pr-0.5">
            {filteredGroups.length ? filteredGroups.map(group => (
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
                            ? 'bg-gradient-to-r from-[#195340] to-[#133e30] text-white shadow-sm'
                            : 'text-[#3f645b] hover:bg-[#eff7f3] hover:text-[#144736]',
                        )}
                      >
                        <Icon size={15} className={cn('shrink-0', active ? 'text-emerald-200' : 'text-[#5f857a] group-hover:text-[#184a3a]')} />
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badge > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums',
                              active
                                ? 'bg-white/20 text-white'
                                : item.badgeTone === 'amber'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-[#e3f3ec] text-[#144736]',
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
            )) : (
              <div className="rounded-xl bg-[#f7faf9] px-3 py-4 text-center text-xs text-[#6d8c83]">
                No menu matching &ldquo;{navQuery}&rdquo;
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Tablet & Mobile Quick Page Switcher */}
        <div className="space-y-2 lg:hidden">
          <div className="flex items-center gap-2">
            <select
              aria-label="Jump to Admin section"
              value={activeId}
              onChange={e => onSelect(e.target.value)}
              className="h-10 w-full rounded-xl border border-emerald-950/[0.1] bg-white px-3 text-xs font-extrabold text-[#12332c] shadow-xs"
            >
              {groups.map(g => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.label}{i.badge > 0 ? ` (${i.badge})` : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="mobile-scroll flex gap-1.5 overflow-x-auto pb-1">
            {flatItems.map(item => {
              const Icon = item.icon;
              const active = activeId === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer',
                    active
                      ? 'bg-[#184a3a] text-white shadow-xs'
                      : 'border border-emerald-950/[0.08] bg-white text-[#486c63] hover:bg-[#eff7f3]',
                  )}
                >
                  <Icon size={13} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className={cn('rounded-full px-1.5 py-0.2 text-[9.5px] font-extrabold', active ? 'bg-white/20 text-white' : 'bg-[#e3f3ec] text-[#144736]')}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Elevated Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-[0_4px_18px_-5px_rgba(15,42,42,0.06)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f4ee] px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.14em] text-[#144736]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              {pageEyebrow}
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#102924] sm:text-[26px]">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[#5c7c73] sm:text-[13px]">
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
