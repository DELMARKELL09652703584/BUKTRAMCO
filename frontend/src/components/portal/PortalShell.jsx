import React from 'react';
import { ChevronDown, ChevronRight, Menu, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils.js';

function NavFilterInput({ value, onChange, className }) {
  return (
    <div className={cn('flex h-9 items-center gap-2 rounded-xl border border-[#d6e5df] bg-[#f7faf9] px-2.5 transition focus-within:border-[#184a3a] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#184a3a]/10', className)}>
      <Search size={13} className="shrink-0 text-[#6e8f85]" />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Jump to menu item..."
        aria-label="Filter navigation menu"
        className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#102924] placeholder:text-[#88a49b] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear menu filter"
          className="rounded-md p-0.5 text-[#6e8f85] hover:bg-[#e5f2ec] hover:text-[#184a3a] cursor-pointer"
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
      <aside className="hidden w-[270px] shrink-0 lg:block">
        <div className="sticky top-[76px] flex max-h-[calc(100vh-96px)] flex-col rounded-2xl border border-emerald-950/[0.08] bg-white shadow-[0_1px_2px_rgba(15,42,36,0.04),0_10px_24px_-12px_rgba(15,42,36,0.1)]">
          {/* Role & Menu Header */}
          <div className="border-b border-[#eaf1ee] p-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#608077]">
              {portalEyebrow}
            </div>
            <div className="mt-1 text-base font-extrabold tracking-tight text-[#0f2922]">
              {portalTitle}
            </div>
            {portalHint && (
              <div className="mt-0.5 text-[11.5px] leading-snug text-[#607f76]">{portalHint}</div>
            )}

            {/* Quick Page Finder */}
            <NavFilterInput value={navQuery} onChange={setNavQuery} className="mt-3" />
          </div>

          {/* Scrollable Navigation Groups */}
          <nav aria-label="Admin Portal navigation" className="mobile-scroll flex-1 space-y-5 overflow-y-auto p-3">
            {filteredGroups.length ? filteredGroups.map(group => (
              <div key={group.label}>
                <div className="px-2.5 pb-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#6d8c83]">
                  {group.label}
                </div>
                <div className="space-y-1">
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
                          'group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all cursor-pointer',
                          active
                            ? 'bg-[#184a3a] text-white shadow-sm shadow-emerald-950/15'
                            : 'text-[#31544b] hover:bg-[#eff7f3] hover:text-[#102924]',
                        )}
                      >
                        <Icon
                          size={15}
                          className={cn(
                            'shrink-0 transition-colors',
                            active ? 'text-emerald-200' : 'text-[#5c8176] group-hover:text-[#184a3a]',
                          )}
                        />
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badge > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums',
                              active
                                ? 'bg-white/20 text-white'
                                : item.badgeTone === 'amber'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-[#dff2ea] text-[#144736]',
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
              <div className="rounded-xl border border-dashed border-[#dce8e2] bg-[#f7faf9] px-3 py-5 text-center text-xs text-[#607f76]">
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
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-950/[0.08] bg-white px-4 py-3 text-left shadow-xs cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eef7f3] text-[#184a3a]">
                <Menu size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#608077]">
                  Menu · {activeGroupLabel}
                </div>
                <div className="truncate text-sm font-extrabold text-[#102924]">{pageTitle}</div>
              </div>
            </div>
            <ChevronDown size={16} className={cn('shrink-0 text-[#5c7d74] transition-transform', mobileMenuOpen && 'rotate-180')} />
          </button>

          {mobileMenuOpen && (
            <div className="mt-2 space-y-4 rounded-2xl border border-emerald-950/[0.08] bg-white p-4 shadow-lg">
              {groups.reduce((n, g) => n + (g.items?.length || 0), 0) > 4 && (
                <NavFilterInput value={navQuery} onChange={setNavQuery} />
              )}
              {filteredGroups.map(group => (
                <div key={group.label}>
                  <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#6d8c83]">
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
                            'flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer',
                            active
                              ? 'bg-[#184a3a] text-white'
                              : 'bg-[#f6faf8] text-[#2c4f46] hover:bg-[#e8f4ee]',
                          )}
                        >
                          <Icon size={14} />
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge > 0 && (
                            <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-extrabold', active ? 'bg-white/20 text-white' : 'bg-[#dff2ea] text-[#144736]')}>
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
                <div className="rounded-xl bg-[#f7faf9] px-3 py-4 text-center text-xs font-medium text-[#6f8e85]">
                  No menu items matching "{navQuery}".
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Elevated Page Header with Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/[0.08] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,42,36,0.04),0_8px_22px_-12px_rgba(15,42,36,0.08)] sm:px-6 sm:py-5">
          <div className="min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#5d7d74]">
              <span className="rounded-md bg-[#eef7f3] px-2 py-0.5 text-[#184a3a]">{activeGroupLabel}</span>
              <ChevronRight size={12} className="text-[#91aba3]" />
              <span className="text-[#355a50]">{pageTitle}</span>
            </div>
            <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#0f2922] sm:text-2xl">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#58786f]">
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
