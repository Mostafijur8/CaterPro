'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';
import { getDashboardPath } from '@/app/lib/auth-utils';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Catering Services', href: '/packages' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}

function getUppercaseName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toUpperCase();
}

function NavbarAvatar({ name, image, size = 'h-9 w-9' }: { name: string; image?: string | null; size?: string }) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
    );
  }

  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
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

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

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

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
      <nav
        className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8"
        aria-label="Main navigation"
      >
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="CaterPro home">
          <Image src="/caterpro-logo.svg" alt="" width={44} height={44} className="h-11 w-11" />
          <span className="brand-wordmark text-xl">
            Cater<span className="text-orange-600">Pro</span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`text-sm font-semibold transition-colors hover:text-orange-600 ${
                isActive(link.href) ? 'text-orange-600' : 'text-gray-700'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={dashboardHref}
            className="text-sm font-semibold text-gray-700 transition-colors hover:text-orange-600"
          >
            Dashboard
          </Link>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {isPending ? (
            <div
              className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 py-1.5 pl-1.5 pr-3"
              role="status"
              aria-label="Checking your session"
            >
              <span className="h-9 w-9 animate-pulse rounded-full bg-gray-200" />
              <span className="h-3.5 w-20 animate-pulse rounded-full bg-gray-200" />
            </div>
          ) : user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setLogoutError(null);
                }}
                className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 text-sm font-semibold text-gray-800 transition-colors hover:border-orange-300 hover:bg-orange-50"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <NavbarAvatar name={user.name || ''} image={user.image} />
                <span className="max-w-28 truncate rounded-lg bg-orange-50 px-2 py-1 text-sm font-bold">
                  <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                    {getUppercaseName(user.name || '') || 'User'}
                  </span>
                </span>
                <svg className="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-3 w-60 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg"
                  role="menu"
                >
                  <div className="border-b border-gray-100 px-3 pb-2.5 pt-1.5">
                    <p className="truncate rounded-lg bg-orange-50 px-2 py-1 text-sm font-bold">
                      <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                        {getUppercaseName(user.name || '') || 'User'}
                      </span>
                    </p>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
                    role="menuitem"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href={`${getDashboardPath(user.role)}/profile`}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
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
                    className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                    role="menuitem"
                  >
                    {isLoggingOut ? 'Signing out...' : 'Logout'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700 lg:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? (
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {mobileOpen && (
        <div
          className="absolute right-4 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto p-2">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive(link.href)
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-gray-700 hover:bg-orange-50 hover:text-orange-700'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={dashboardHref}
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
            >
              Dashboard
            </Link>

            <div className="mt-2 border-t border-gray-100 pt-2">
              {isPending ? (
                <div className="flex items-center gap-3 px-3 py-2" role="status" aria-label="Checking your session">
                  <span className="h-9 w-9 animate-pulse rounded-full bg-gray-200" />
                  <span className="h-4 w-32 animate-pulse rounded-full bg-gray-200" />
                </div>
              ) : user ? (
                <>
                  <div className="mb-1 flex items-center gap-3 px-3 py-2">
                    <NavbarAvatar name={user.name || ''} image={user.image} />
                    <div className="min-w-0">
                      <p className="truncate rounded-lg bg-orange-50 px-2 py-1 text-sm font-bold">
                        <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                          {getUppercaseName(user.name || '') || 'User'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`${getDashboardPath(user.role)}/profile`}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
                  >
                    Update Profile
                  </Link>
                  {logoutError && (
                    <p className="mt-1 px-3 py-1 text-xs font-medium text-red-600" role="alert">
                      {logoutError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={isLoggingOut}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoggingOut ? 'Signing out...' : 'Logout'}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 px-1 pb-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn btn-neutral px-3 py-2 text-xs"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn btn-primary px-3 py-2 text-xs"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
