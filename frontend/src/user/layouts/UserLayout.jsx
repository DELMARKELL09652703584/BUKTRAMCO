import React from 'react';
import { Clock, CreditCard, Home, User } from 'lucide-react';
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
  activeTripCount,
  activeTab,
  onTabChange,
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
        title="Open passenger account"
        onClick={() => onTabChange('account')}
        className="rounded-full transition hover:scale-105 cursor-pointer"
      >
        <span className="sr-only">Open passenger account </span>
        <InitialsAvatar
          name={fullName || 'Passenger'}
          color="#08795e"
          size="sm"
        />
      </button>
    </>
  ) : null;

  return (
    <MobileShell
      brandSubtitle="Passenger · EV Taxi"
      showHeader={isAuthenticated}
      headerRight={headerRight}
      tabs={navTabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
    >
      {children}
    </MobileShell>
  );
}
