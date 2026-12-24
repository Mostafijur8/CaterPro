'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';
import {
  DASHBOARD_NAV,
  normalizeDashboardRole,
  type DashboardRole,
} from '@/app/lib/dashboard-nav';
import DashboardIcon from './icons';
import ProfileAvatar from '../ProfileAvatar';
import AiChatWidget from './AiChatWidget';

export interface DashboardUser {
  name: string;
  email: string;
  image: string | null;
  role: string;
}

interface DashboardShellProps {
  user: DashboardUser;
  children: ReactNode;
}

const ROLE_LABELS: Record<DashboardRole, string> = {
  CUSTOMER: 'Customer',
  MANAGER: 'Catering Manager',
  ADMIN: 'Administrator',
};

function getDisplayName(name: string) {
  return name.trim() || 'User';
}

export default function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeDropdown = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', closeDropdown);
    return () => document.removeEventListener('mousedown', closeDropdown);
  }, []);

  const role = normalizeDashboardRole(user.role);
  const roleLabel = ROLE_LABELS[role];
  const displayName = getDisplayName(user.name);
  const navItems = DASHBOARD_NAV[role];
  const profileHref =
    role === 'ADMIN'
      ? '/dashboard/admin/profile'
      : role === 'MANAGER'
        ? '/dashboard/manager/profile'
        : '/dashboard/customer/profile';
  const activeItem =
    navItems.find((item) => item.href === pathname) ??
    navItems.find((item) => pathname.startsWith(`${item.href}/`));

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError('');
    setProfileOpen(false);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setLogoutError('Could not sign you out. Please try again.');
        setIsLoggingOut(false);
        return;
      }

      router.replace('/login?signedOut=1');
    } catch {
      setLogoutError('Could not sign you out. Please try again.');
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffbf7] text-gray-900 lg:flex">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-gray-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-5">
          <Link href="/" className="flex items-center gap-3" aria-label="CaterPro home">
            <Image src="/caterpro-logo.svg" alt="" width={36} height={36} className="h-9 w-9" />
            <span>
              <span className="block text-lg font-extrabold leading-tight tracking-tight text-gray-900">
                Cater<span className="text-orange-600">Pro</span>
              </span>
              <span className="block text-[11px] font-medium text-gray-400">
                {roleLabel} Dashboard
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <DashboardIcon name="close" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label={`${roleLabel} navigation`}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Menu
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isOverview = item.href.split('/').length === 3;
              const isActive = isOverview
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              if (item.href === '#ai-chat') {
                return (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('caterpro-open-ai-chat'))}
                      onClickCapture={() => setSidebarOpen(false)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-gray-600 transition hover:bg-orange-50 hover:text-orange-700"
                    >
                      <DashboardIcon name={item.icon} className="h-5 w-5 shrink-0" />
                      {item.label}
                    </button>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-gray-600 hover:bg-orange-50 hover:text-orange-700'
                    }`}
                  >
                    <DashboardIcon name={item.icon} className="h-5 w-5 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-gray-100 p-4">
          <Link href={profileHref} className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-orange-50">
            <ProfileAvatar name={displayName} image={user.image} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
            </div>
          </Link>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-orange-700">
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <DashboardIcon name="logout" className="h-4 w-4" />
              {isLoggingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>

          {logoutError && (
            <p className="mt-2 text-xs font-medium text-red-600" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-gray-600 transition hover:bg-orange-50 hover:text-orange-600 lg:hidden"
              aria-label="Open sidebar"
            >
              <DashboardIcon name="menu" className="h-6 w-6" />
            </button>

            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-400">{roleLabel} Dashboard</p>
              <h1 className="truncate text-lg font-bold text-gray-900">
                {activeItem?.label ?? 'Dashboard'}
              </h1>
            </div>
          </div>

          <div ref={profileRef} className="relative flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className="flex shrink-0 items-center gap-3 rounded-full py-1 pl-2 pr-1 transition hover:bg-orange-50"
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <div className="hidden text-right sm:block">
                <p className="max-w-40 truncate text-sm font-semibold text-gray-800">{displayName}</p>
              </div>
              <ProfileAvatar name={displayName} image={user.image} size="sm" />
              <svg className="hidden h-4 w-4 text-gray-400 sm:block" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {profileOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg"
                role="menu"
              >
                <div className="border-b border-gray-100 px-3 pb-2.5 pt-1.5">
                  <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
                </div>
                <Link
                  href={profileHref}
                  onClick={() => setProfileOpen(false)}
                  className="mt-1 block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  role="menuitem"
                >
                  Update Profile
                </Link>
                {logoutError && (
                  <p className="px-3 py-1.5 text-xs font-medium text-red-600" role="alert">
                    {logoutError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                  className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  role="menuitem"
                >
                  {isLoggingOut ? 'Signing out...' : 'Logout'}
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <AiChatWidget role={role} />
    </div>
  );
}
