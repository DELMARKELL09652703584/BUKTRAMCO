import React from 'react';
import { CalendarClock, Navigation, Power, UserCheck, Wallet } from 'lucide-react';
import MobileShell from '@/components/mobile/MobileShell.jsx';
import { cn } from '@/lib/utils.js';

/**
 * Shared mobile shell layout for the Driver App with duty availability
 * header toggle, live EV battery status bar, and 4 bottom navigation tabs.
 */
export default function DriverLayout({
  vehicle,
  activeDriver,
  canUpdateAvailability,
  driverOnline,
  currentBattery,
  activeCharging,
  pendingCount,
  scheduledCount,
  activeTab,
  onTabChange,
  onToggleAvailability,
  isAuthenticated = true,
  children,
}) {
  const navTabs = [
    { id: 'home', icon: Navigation, label: 'Trips', badge: pendingCount },
    { id: 'schedule', icon: CalendarClock, label: 'Schedule', badge: scheduledCount },
    { id: 'earnings', icon: Wallet, label: 'Earnings', badge: 0 },
    { id: 'profile', icon: UserCheck, label: 'Profile', badge: 0 },
  ];

  const headerRight = isAuthenticated && canUpdateAvailability && activeDriver ? (
    <button
      type="button"
      onClick={() => onToggleAvailability(activeDriver.id, !driverOnline)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95 cursor-pointer',
        driverOnline
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-xs'
          : 'border-slate-200 bg-slate-100 text-slate-600',
      )}
    >
      <span
        className={cn(
          'h-2 w-2 rounded-full',
          driverOnline ? 'animate-pulse bg-emerald-500' : 'bg-slate-400',
        )}
      />
      <Power size={11} />
      <span>{driverOnline ? 'Online' : 'Offline'}</span>
    </button>
  ) : null;

  return (
    <MobileShell
      brandSubtitle={
        isAuthenticated
          ? `${vehicle?.id || 'EV'} · ${vehicle?.plate || 'TAXI'} · DRIVER`
          : 'DRIVER PORTAL · ADMIN PROVISIONED'
      }
      headerRight={headerRight}
      batteryPct={currentBattery}
      charging={Boolean(activeCharging)}
      tabs={isAuthenticated ? navTabs : []}
      activeTab={activeTab}
      onTabChange={onTabChange}
    >
      {children}
    </MobileShell>
  );
}
