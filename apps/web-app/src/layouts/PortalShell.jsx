import React from 'react';
import {
  ChevronDown, ChevronRight, Menu, Search, X, Zap,
} from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import TopBar from '@/layouts/TopBar.jsx';
import { cn } from '@/lib/utils.js';

function SidebarSearch({ value, onChange, inputRef }) {
  return (
    <div className="flex h-8.5 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 transition focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-zinc-900/5">
      <Search size={13.5} className="shrink-0 text-zinc-400" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Search..."
        aria-label="Filter navigation menu"
        className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
        >
          <X size={12} />
        </button>
      ) : (
        <kbd className="hidden rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-400 sm:inline-block">
          ⌘K
        </kbd>
      )}
    </div>
  );
}

/**
 * Shadcn-inspired full-height collapsible sidebar shell:
 * - Expanded (244px): brand mark, ⌘K search, collapsible nav groups with subtle active pills, bottom live status card
 * - Collapsed (60px icon-rail): crisp icons with dark hover tooltips and floating white flyout submenus
 * - Integrated minimalist 56px TopBar sitting directly to the right of the sidebar
 */
export default function PortalShell({
  groups = [],
  activeId,
  onSelect,
  pageTitle,
  pageSubtitle,
  headerRight,
  children,
}) {
  const { wsConnected, fleet = [], bookings = [] } = useApp();
  const [navQuery, setNavQuery] = React.useState('');
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState(() => new Set());
  const [hoveredRailGroup, setHoveredRailGroup] = React.useState(null);
  const [hoveredRailItem, setHoveredRailItem] = React.useState(null);
  const searchInputRef = React.useRef(null);

  // ⌘K / Ctrl+K focuses sidebar search (and expands rail if collapsed)
  React.useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCollapsed(false);
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const normalizedQuery = navQuery.trim().toLowerCase();
  const filteredGroups = groups
    .map(group => ({
      ...group,
      items: (group.items || []).filter(
        item =>
          !normalizedQuery
          || item.label.toLowerCase().includes(normalizedQuery)
          || group.label.toLowerCase().includes(normalizedQuery),
      ),
    }))
    .filter(group => group.items.length > 0);

  const onlineEvs = fleet.filter(v => v.status === 'available' || v.status === 'on-trip').length;
  const activeTrips = bookings.filter(b => ['pending', 'confirmed', 'driver_assigned', 'en-route', 'in-progress'].includes(b.status)).length;

  function handleSelect(id) {
    onSelect(id);
    setMobileDrawerOpen(false);
    setHoveredRailGroup(null);
  }

  function toggleGroup(label) {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  return (
    <div className="flex min-h-dvh w-full bg-white text-zinc-950">
      {/* Desktop Full-Height Collapsible Sidebar */}
      <aside
        className={cn(
          'sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-zinc-200/80 bg-[#fafafa] transition-[width] duration-200 ease-out lg:flex',
          collapsed ? 'w-[60px]' : 'w-[244px]',
        )}
      >
        {/* Brand Row (matches TopBar 56px height) */}
        <div
          className={cn(
            'flex h-14 shrink-0 items-center',
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-4',
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-white">
            <Zap size={14} fill="currentColor" />
          </div>
          {!collapsed && (
            <span className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-950">
              BUKTRAMCO
            </span>
          )}
        </div>

        {/* Search Input (expanded) or Search Icon Button (collapsed) */}
        <div className={cn('shrink-0 pb-2', collapsed ? 'flex justify-center px-2' : 'px-3')}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                window.setTimeout(() => searchInputRef.current?.focus(), 60);
              }}
              title="Search navigation (⌘K)"
              aria-label="Search navigation"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 cursor-pointer"
            >
              <Search size={16} />
            </button>
          ) : (
            <SidebarSearch value={navQuery} onChange={setNavQuery} inputRef={searchInputRef} />
          )}
        </div>

        {/* Navigation List */}
        {!collapsed ? (
          <nav aria-label="Portal navigation" className="mobile-scroll flex-1 space-y-4 overflow-y-auto px-3 py-2">
            {filteredGroups.length ? filteredGroups.map(group => {
              const isGroupCollapsed = !normalizedQuery && collapsedGroups.has(group.label);
              const groupHasActive = group.items.some(i => i.id === activeId);
              return (
                <div key={group.label}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.label)}
                    className="flex w-full items-center justify-between px-2 pb-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-700 cursor-pointer"
                  >
                    <span className="truncate">{group.label}</span>
                    {isGroupCollapsed ? (
                      <ChevronRight size={12} className="shrink-0 opacity-70" />
                    ) : (
                      <ChevronDown size={12} className="shrink-0 opacity-70" />
                    )}
                  </button>

                  {!isGroupCollapsed && (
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
                              'group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer',
                              active
                                ? 'bg-zinc-200/75 font-medium text-zinc-950'
                                : 'font-normal text-zinc-600 hover:bg-zinc-200/45 hover:text-zinc-950',
                            )}
                          >
                            <Icon
                              size={15}
                              strokeWidth={active ? 2 : 1.75}
                              className={cn(
                                'shrink-0',
                                active ? 'text-zinc-950' : 'text-zinc-500 group-hover:text-zinc-900',
                              )}
                            />
                            <span className="flex-1 truncate text-left">{item.label}</span>
                            {item.badge > 0 && (
                              <span
                                className={cn(
                                  'rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                                  item.badgeTone === 'amber'
                                    ? 'border border-amber-200 bg-amber-50 text-amber-700'
                                    : 'border border-emerald-200 bg-emerald-50 text-emerald-700',
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {isGroupCollapsed && groupHasActive && (
                    <div className="mx-2 mt-0.5 h-0.5 w-6 rounded-full bg-zinc-900" />
                  )}
                </div>
              );
            }) : (
              <div className="rounded-lg border border-dashed border-zinc-200 bg-white px-3 py-5 text-center text-xs text-zinc-500">
                No section matching &ldquo;{navQuery}&rdquo;
              </div>
            )}
          </nav>
        ) : (
          /* Collapsed Icon Rail with Dark Tooltips & Floating White Flyouts */
          <nav
            aria-label="Collapsed portal navigation"
            className="flex flex-1 flex-col items-center gap-1 overflow-visible px-2 py-2"
          >
            {groups.map((group, gIdx) => {
              const firstItem = group.items[0];
              if (!firstItem) return null;
              const isMulti = group.items.length > 1;
              return (
                <React.Fragment key={group.label}>
                  {gIdx > 0 && <div className="my-1.5 h-px w-6 bg-zinc-200" />}
                  {group.items.map(item => {
                    const Icon = item.icon;
                    const active = activeId === item.id;
                    const showFlyout = isMulti && hoveredRailGroup === item.id;
                    const showTooltip = !isMulti && hoveredRailItem === item.id;
                    return (
                      <div
                        key={item.id}
                        className="relative"
                        onMouseEnter={() => {
                          setHoveredRailItem(item.id);
                          if (isMulti && item.id === firstItem.id) setHoveredRailGroup(item.id);
                        }}
                        onMouseLeave={() => {
                          setHoveredRailItem(prev => (prev === item.id ? null : prev));
                          setHoveredRailGroup(prev => (prev === item.id ? null : prev));
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          aria-label={item.label}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer',
                            active
                              ? 'bg-zinc-200/80 text-zinc-950'
                              : 'text-zinc-500 hover:bg-zinc-200/50 hover:text-zinc-950',
                          )}
                        >
                          <Icon size={16} strokeWidth={active ? 2 : 1.75} />
                          {item.badge > 0 && (
                            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
                          )}
                        </button>

                        {/* Dark single-item tooltip (exact match to screenshot #2) */}
                        {(showTooltip || (hoveredRailItem === item.id && !showFlyout)) && (
                          <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-md bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-md">
                            {item.label}
                          </div>
                        )}

                        {/* Floating white flyout submenu for group anchor (exact match to screenshot #3) */}
                        {showFlyout && (
                          <div className="absolute left-full top-0 z-50 ml-2 w-48 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                            <div className="px-2.5 py-1.5 text-[11px] font-semibold text-zinc-400">
                              {group.label}
                            </div>
                            <div className="space-y-0.5">
                              {group.items.map(sub => {
                                const subActive = activeId === sub.id;
                                return (
                                  <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => handleSelect(sub.id)}
                                    className={cn(
                                      'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer',
                                      subActive
                                        ? 'bg-zinc-100 font-medium text-zinc-950'
                                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950',
                                    )}
                                  >
                                    <span className="truncate">{sub.label}</span>
                                    {sub.badge > 0 && (
                                      <span className="ml-2 text-[10px] font-semibold text-zinc-500 tabular-nums">
                                        {sub.badge}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {/* Bottom Compact Fleet & System Status Card (expanded only) */}
        {!collapsed && (
          <div className="shrink-0 p-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-950">Fleet Telemetry</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <span className={cn('h-1.5 w-1.5 rounded-full', wsConnected ? 'bg-emerald-500' : 'bg-amber-500')} />
                  {wsConnected ? 'Live' : 'Sync'}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-zinc-500">
                {onlineEvs} of {fleet.length} EV units active · {activeTrips} open trips
              </p>
              <button
                type="button"
                onClick={() => handleSelect('map')}
                className="mt-2.5 flex h-8 w-full items-center justify-center rounded-lg bg-zinc-950 text-xs font-medium text-white transition-colors hover:bg-zinc-800 cursor-pointer"
              >
                Open Live Corridor Map
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/35 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col border-r border-zinc-200 bg-[#fafafa] shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-zinc-200/80 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-white">
                  <Zap size={14} fill="currentColor" />
                </div>
                <span className="text-[14.5px] font-semibold tracking-tight text-zinc-950">BUKTRAMCO</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/60"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-3 pb-2">
              <SidebarSearch value={navQuery} onChange={setNavQuery} />
            </div>
            <nav className="mobile-scroll flex-1 space-y-4 overflow-y-auto px-3 py-2">
              {filteredGroups.map(group => (
                <div key={group.label}>
                  <div className="px-2 pb-1 text-[11px] font-medium text-zinc-400">{group.label}</div>
                  <div className="space-y-0.5">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const active = activeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          className={cn(
                            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors cursor-pointer',
                            active
                              ? 'bg-zinc-200/80 font-medium text-zinc-950'
                              : 'text-zinc-600 hover:bg-zinc-200/45 hover:text-zinc-950',
                          )}
                        >
                          <Icon size={15} />
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge > 0 && (
                            <span className="rounded-md bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 tabular-nums">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Right Column: Integrated TopBar + Crisp White Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <TopBar
          sidebarCollapsed={collapsed}
          onToggleSidebar={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setMobileDrawerOpen(v => !v);
            } else {
              setCollapsed(v => !v);
            }
          }}
        />

        <main className="mx-auto w-full max-w-[1520px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-7">
          {/* Clean Page Title Bar (no eyebrow kicker above heading) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-[22px]">
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="mt-0.5 max-w-2xl text-[13px] text-zinc-500">
                  {pageSubtitle}
                </p>
              )}
            </div>
            {headerRight && (
              <div className="no-print flex flex-wrap items-center gap-2">{headerRight}</div>
            )}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
