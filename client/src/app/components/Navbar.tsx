'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';
import { getDashboardPath } from '@/app/lib/auth-utils';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Catering Services', href: '/packages' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user ?? null;
  const dashboardHref = user ? getDashboardPath(user.role) : '/dashboard';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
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

  const logout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setLogoutError('Could not sign you out. Please try again.');
        setIsLoggingOut(false);
        return;
      }

      setProfileOpen(false);
      setMobileOpen(false);
      router.replace('/login?signedOut=1');
    } catch {
      setLogoutError('Could not sign you out. Please try again.');
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-orange-100 bg-white/95 shadow-sm backdrop-blur">
      <nav
        className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8"
        aria-label="Main navigation"
      >
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="CaterPro home">
          <Image src="/caterpro-logo.svg" alt="" width={44} height={44} className="h-11 w-11" />
          <span className="text-xl font-bold tracking-tight text-gray-900">
            Cater<span className="text-orange-500">Pro</span>
          </span>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-semibold text-gray-700 transition hover:text-orange-600"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={dashboardHref}
            className="text-sm font-semibold text-gray-700 transition hover:text-orange-600"
          >
            Dashboard
          </Link>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <div
              className="flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50/60 py-1.5 pl-1.5 pr-3"
              role="status"
              aria-label="Checking your session"
            >
              <span className="h-9 w-9 animate-pulse rounded-full bg-orange-100" />
              <span className="h-3.5 w-20 animate-pulse rounded-full bg-orange-100" />
            </div>
          ) : user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setLogoutError(null);
                }}
                className="flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 py-1.5 pl-1.5 pr-3 text-sm font-semibold text-gray-800 transition hover:border-orange-200"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <img
                  src={user.image || '/profile-avatar.svg'}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover"
                />
                <span className="max-w-28 truncate">{user.name}</span>
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-3 w-60 rounded-xl border border-gray-100 bg-white p-2 shadow-xl"
                  role="menu"
                >
                  <div className="border-b border-gray-100 px-3 pb-2.5 pt-1.5">
                    <p className="truncate text-sm font-semibold text-gray-800">{user.name}</p>
                    <p className="truncate text-xs text-gray-400">{user.email}</p>
                  </div>
                  <Link
                    href={getDashboardPath(user.role)}
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 block rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                    role="menuitem"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href={`${getDashboardPath(user.role)}/profile`}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-orange-50 hover:text-orange-600"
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
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    role="menuitem"
                  >
                    {isLoggingOut ? 'Signing out...' : 'Logout'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:text-orange-600"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-gray-700 hover:bg-orange-50 hover:text-orange-600 lg:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? (
            <svg
              className="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg
              className="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {mobileOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 bottom-0 top-20 z-30 bg-gray-950/15 backdrop-blur-[1px] lg:hidden"
          />
          <div className="absolute inset-x-0 top-[calc(100%-1px)] z-40 px-3 pb-3 lg:hidden">
          <div className="mx-auto max-h-[calc(100dvh-6rem)] w-full max-w-sm overflow-y-auto rounded-2xl border border-orange-100 bg-white/98 p-2 shadow-2xl shadow-gray-900/15 backdrop-blur-xl">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-orange-600"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={dashboardHref}
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-orange-600"
            >
              Dashboard
            </Link>

            <div className="mt-2 border-t border-gray-100 pt-2">
              {isPending ? (
                <div
                  className="flex items-center gap-3 px-3 py-2"
                  role="status"
                  aria-label="Checking your session"
                >
                  <span className="h-10 w-10 animate-pulse rounded-full bg-orange-100" />
                  <span className="h-4 w-32 animate-pulse rounded-full bg-orange-100" />
                </div>
              ) : user ? (
                <>
                  <div className="mb-1 flex items-center gap-3 px-3 py-2">
                    <img
                      src={user.image || '/profile-avatar.svg'}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-800">{user.name}</p>
                      <p className="truncate text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <Link
                    href={`${getDashboardPath(user.role)}/profile`}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-orange-50 hover:text-orange-600"
                  >
                    Update Profile
                  </Link>
                  {logoutError && (
                    <p
                      className="mt-1 px-3 py-1.5 text-xs font-medium text-red-600"
                      role="alert"
                    >
                      {logoutError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoggingOut ? 'Signing out...' : 'Logout'}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-orange-200 px-4 py-3 text-center text-sm font-semibold text-gray-700"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-orange-500 px-4 py-3 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
          </div>
        </>
      )}
    </header>
  );
}
