import React from 'react';
import { ChevronDown, ChevronRight, Menu, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils.js';

function NavFilterInput({ value, onChange, className }) {
  return (
    <div className={cn('flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 transition focus-within:border-[#0f523e] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0f523e]/10', className)}>
      <Search size={13} className="shrink-0 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Find section..."
        aria-label="Filter navigation menu"
        className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear menu filter"
          className="rounded-md p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}

/**
 * Clean, responsive two-column SaaS portal layout featuring:
 * - Searchable sticky desktop navigation rail with clear section headers
 * - Collapsible mobile/tablet navigation drawer
 * - Elevated page header with section breadcrumb, clear title, and right action bar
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
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-[256px] shrink-0 lg:block">
        <div className="sticky top-[72px] flex max-h-[calc(100vh-92px)] flex-col rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {/* Role & Menu Header */}
          <div className="border-b border-slate-100 p-4">
            <div className="text-[11px] font-medium text-slate-500">
              {portalEyebrow}
            </div>
            <div className="mt-0.5 text-[15px] font-bold tracking-tight text-slate-900">
              {portalTitle}
            </div>
            {portalHint && (
              <div className="mt-0.5 text-xs text-slate-500">{portalHint}</div>
            )}

            {/* Quick Page Finder */}
            <NavFilterInput value={navQuery} onChange={setNavQuery} className="mt-3" />
          </div>

          {/* Scrollable Navigation Groups */}
          <nav aria-label="Admin Portal navigation" className="mobile-scroll flex-1 space-y-5 overflow-y-auto p-3">
            {filteredGroups.length ? filteredGroups.map(group => (
              <div key={group.label}>
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400">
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
                            ? 'bg-[#0f523e] text-white font-semibold'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900',
                        )}
                      >
                        <Icon
                          size={15}
                          className={cn(
                            'shrink-0 transition-colors',
                            active ? 'text-emerald-200' : 'text-slate-400 group-hover:text-[#0f523e]',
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
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-[#0f523e]',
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
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">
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
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0f523e]">
                <Menu size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-500">
                  {activeGroupLabel}
                </div>
                <div className="truncate text-sm font-bold text-slate-900">{pageTitle}</div>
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
                              ? 'bg-[#0f523e] font-semibold text-white'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100',
                          )}
                        >
                          <Icon size={14} />
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge > 0 && (
                            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-[#0f523e]')}>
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

        {/* Clean Borderless Editorial Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/90 pb-4">
          <div className="min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
              <span className="text-[#0f523e]">{activeGroupLabel}</span>
              <ChevronRight size={13} className="text-slate-300" />
              <span>{pageTitle}</span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">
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
