import type { DashboardIconName } from '@/app/components/dashboard/icons';

export type DashboardRole = 'CUSTOMER' | 'MANAGER' | 'ADMIN';

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: DashboardIconName;
}

export const DASHBOARD_NAV: Record<DashboardRole, DashboardNavItem[]> = {
  CUSTOMER: [
    { label: 'Overview', href: '/dashboard/customer', icon: 'overview' },
    { label: 'AI Chat', href: '#ai-chat', icon: 'chat' },
    { label: 'My Bookings', href: '/dashboard/customer/bookings', icon: 'calendar' },
    { label: 'Payments', href: '/dashboard/customer/payments', icon: 'wallet' },
    { label: 'Profile', href: '/dashboard/customer/profile', icon: 'user' },
    { label: 'Explore Packages', href: '/packages', icon: 'box' },
  ],
  MANAGER: [
    { label: 'Overview', href: '/dashboard/manager', icon: 'overview' },
    { label: 'AI Chat', href: '#ai-chat', icon: 'chat' },
    { label: 'My Packages', href: '/dashboard/manager/packages', icon: 'box' },
    { label: 'Booking Requests', href: '/dashboard/manager/bookings', icon: 'calendar' },
    { label: 'Events', href: '/dashboard/manager/events', icon: 'flag' },
    { label: 'Payments', href: '/dashboard/manager/payments', icon: 'wallet' },
    { label: 'Profile', href: '/dashboard/manager/profile', icon: 'user' },
  ],
  ADMIN: [
    { label: 'Overview', href: '/dashboard/admin', icon: 'overview' },
    { label: 'AI Chat', href: '#ai-chat', icon: 'chat' },
    { label: 'Managers', href: '/dashboard/admin/managers', icon: 'users' },
    { label: 'Customers', href: '/dashboard/admin/customers', icon: 'user' },
    { label: 'Packages', href: '/dashboard/admin/packages', icon: 'box' },
    { label: 'Categories', href: '/dashboard/admin/categories', icon: 'tag' },
    { label: 'Bookings', href: '/dashboard/admin/bookings', icon: 'calendar' },
    { label: 'Transactions', href: '/dashboard/admin/transactions', icon: 'receipt' },
    { label: 'Profile', href: '/dashboard/admin/profile', icon: 'user' },
  ],
};

export function normalizeDashboardRole(role?: string | null): DashboardRole {
  const normalized = role?.toUpperCase();

  if (normalized === 'ADMIN') return 'ADMIN';
  if (normalized === 'MANAGER' || normalized === 'CATERING_MANAGER') {
    return 'MANAGER';
  }

  return 'CUSTOMER';
}

export function getDashboardNav(role?: string | null) {
  return DASHBOARD_NAV[normalizeDashboardRole(role)];
}
