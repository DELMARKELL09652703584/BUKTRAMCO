import React from 'react';
import { Bell, Clock, CreditCard, Home, User } from 'lucide-react';
import { hasPermission } from '@/app/permissions.js';
import { InitialsAvatar } from '@/components/mobile/MobilePrimitives.jsx';
import MobileShell from '@/components/mobile/MobileShell.jsx';

const BASE_TABS = [
  { id: 'home', icon: Home, label: 'Home', permission: 'rides.read.own' },
  { id: 'trips', icon: Clock, label: 'Trips', permission: 'rides.read.own' },
  { id: 'payments', icon: CreditCard, label: 'Payments', permission: 'payments.read.own' },
  { id: 'account', icon: User, label: 'Account', permission: 'profile.manage.own' },
];

/**
 * Shared mobile shell layout for the User / Client App, including top bar
 * notifications, passenger profile avatar, and permission-scoped bottom tabs.
 */
export default function UserLayout({
  fullName,
  unreadNotifs,
  activeTripCount,
  activeTab,
  onTabChange,
  onOpenNotifications,
  isAuthenticated = true,
  children,
}) {
  const navTabs = isAuthenticated
    ? BASE_TABS
      .filter(item => hasPermission('user', item.permission))
      .map(item => ({
        ...item,
        badge: item.id === 'trips' ? activeTripCount : 0,
      }))
    : [];

  const headerRight = isAuthenticated ? (
    <>
      <button
        type="button"
        aria-label="Passenger notifications"
        onClick={onOpenNotifications}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-emerald-950/10 bg-[#f5f8f7] text-[#184a3a] transition hover:bg-[#e6f3ec] cursor-pointer"
      >
        <Bell size={16} />
        {unreadNotifs > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white tabular-nums">
            {unreadNotifs}
          </span>
        )}
      </button>
      <button
        type="button"
        aria-label="Open passenger account"
        onClick={() => onTabChange('account')}
        className="rounded-full transition hover:scale-105 cursor-pointer"
      >
        <InitialsAvatar
          name={fullName || 'Alex Santos'}
          color="#184a3a"
          size="sm"
          online
        />
      </button>
    </>
  ) : null;

  return (
    <MobileShell
      brandSubtitle={isAuthenticated ? 'PASSENGER · EV TAXI' : 'MOBILE APP · SIGN IN / REGISTER'}
      headerRight={headerRight}
      tabs={navTabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
    >
      {children}
    </MobileShell>
  );
}
