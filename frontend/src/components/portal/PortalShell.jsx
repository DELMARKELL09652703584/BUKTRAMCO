import React from 'react';
import { ChevronDown, ChevronRight, Menu, Search, X, Zap } from 'lucide-react';
import { cn } from '@/lib/utils.js';

function NavFilterInput({ value, onChange, dark = false, className }) {
  return (
    <div
      className={cn(
        'flex h-9 items-center gap-2 rounded-xl border px-2.5 transition',
        dark
          ? 'border-white/10 bg-white/[0.07] focus-within:border-[#60a5fa] focus-within:bg-white/[0.11]'
          : 'border-slate-200 bg-slate-50/80 focus-within:border-[#2563eb] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563eb]/15',
        className,
      )}
    >
      <Search size={13} className={cn('shrink-0', dark ? 'text-slate-400' : 'text-slate-400')} />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Find section..."
        aria-label="Filter navigation menu"
        className={cn(
          'min-w-0 flex-1 bg-transparent text-xs font-medium focus:outline-none',
          dark ? 'text-white placeholder:text-slate-400' : 'text-[#0b1f3a] placeholder:text-slate-400',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear menu filter"
          className={cn(
            'rounded-md p-0.5 cursor-pointer',
            dark ? 'text-slate-300 hover:bg-white/15 hover:text-white' : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700',
          )}
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

/**
 * Slide 5 inspired enterprise two-column layout featuring:
 * - Deep Navy (#0B1F3A) sticky desktop navigation rail with Royal Blue active pills
 * - Responsive mobile/tablet drawer menu
 * - Clean editorial page header with action bar
 */
export default function PortalShell({
  portalEyebrow,
  portalTitle,
  portalHint,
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
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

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

  let activeGroupLabel = pageEyebrow;
  for (const g of groups) {
    if ((g.items || []).some(i => i.id === activeId)) {
      activeGroupLabel = g.label;
      break;
    }
  }

  function handleSelect(id) {
    onSelect(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="mx-auto flex max-w-[1640px] gap-6 px-4 py-5 sm:px-6 lg:py-6">
      {/* Desktop Deep Navy Sidebar (Slide 5) */}
      <aside className="hidden w-[256px] shrink-0 lg:block">
        <div className="sticky top-[72px] flex max-h-[calc(100vh-92px)] flex-col overflow-hidden rounded-2xl border border-[#0b1f3a] bg-[#0b1f3a] text-slate-200 shadow-[0_14px_34px_-14px_rgba(11,31,58,0.45)]">
          {/* Brand + Active Role Card */}
          <div className="border-b border-white/10 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-xs">
                <Zap size={15} fill="currentColor" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold tracking-[0.12em] text-white">BUKTRAMCO</div>
                <div className="text-[10px] font-medium tracking-wider text-slate-400">EV TAXI · MOBILITY OS</div>
              </div>
            </div>

            <div className="mt-3.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-300/90">
                {portalEyebrow}
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-white">
                {portalTitle}
              </div>
              {portalHint && (
                <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300/80">{portalHint}</div>
              )}
            </div>

            <NavFilterInput dark value={navQuery} onChange={setNavQuery} className="mt-3" />
          </div>

          {/* Scrollable Navigation Groups */}
          <nav aria-label="Admin Portal navigation" className="mobile-scroll flex-1 space-y-5 overflow-y-auto p-3">
            {filteredGroups.length ? filteredGroups.map(group => (
              <div key={group.label}>
                <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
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
                        onClick={() => handleSelect(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                          active
                            ? 'bg-[#2563eb] font-semibold text-white shadow-sm shadow-blue-950/30'
                            : 'text-slate-300 hover:bg-white/[0.08] hover:text-white',
                        )}
                      >
                        <Icon
                          size={15}
                          className={cn(
                            'shrink-0 transition-colors',
                            active ? 'text-white' : 'text-slate-400 group-hover:text-blue-300',
                          )}
                        />
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badge > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums',
                              active
                                ? 'bg-white/20 text-white'
                                : item.badgeTone === 'amber'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-blue-500/20 text-blue-200',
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
              <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.04] px-3 py-5 text-center text-xs text-slate-400">
                No menu matching &ldquo;{navQuery}&rdquo;
              </div>
            )}
          </nav>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 space-y-5">
        {/* Clean Mobile / Tablet Menu Drawer Trigger */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(v => !v)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-xs cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0b1f3a] text-white">
                <Menu size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#2563eb]">
                  {activeGroupLabel}
                </div>
                <div className="truncate text-sm font-bold text-[#0b1f3a]">{pageTitle}</div>
              </div>
            </div>
            <ChevronDown size={16} className={cn('shrink-0 text-slate-400 transition-transform', mobileMenuOpen && 'rotate-180')} />
          </button>

          {mobileMenuOpen && (
            <div className="mt-2 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
              {groups.reduce((n, g) => n + (g.items?.length || 0), 0) > 4 && (
                <NavFilterInput value={navQuery} onChange={setNavQuery} />
              )}
              {filteredGroups.map(group => (
                <div key={group.label}>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
                    {group.label}
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const active = activeId === item.id;
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => handleSelect(item.id)}
                          className={cn(
                            'flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer',
                            active
                              ? 'bg-[#2563eb] font-semibold text-white'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100',
                          )}
                        >
                          <Icon size={14} />
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge > 0 && (
                            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', active ? 'bg-white/20 text-white' : 'bg-[#eff6ff] text-[#2563eb]')}>
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filteredGroups.length === 0 && (
                <div className="rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                  No menu items matching &ldquo;{navQuery}&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Editorial Page Header (Slide 5) */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/90 pb-4">
          <div className="min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="text-[#2563eb]">{activeGroupLabel}</span>
              <ChevronRight size={13} className="text-slate-300" />
              <span className="text-slate-600">{pageTitle}</span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-[#0b1f3a] sm:text-2xl">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">
                {pageSubtitle}
              </p>
            )}
          </div>
          {headerRight && (
            <div className="no-print flex flex-wrap items-center gap-2">{headerRight}</div>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}
