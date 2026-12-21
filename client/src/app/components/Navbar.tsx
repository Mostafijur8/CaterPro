'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface User {
  name: string;
  profileImage?: string;
}

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Catering Services', href: '/#services' },
  { label: 'About Us', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];

export default function Navbar() {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;

    const storedUser = window.localStorage.getItem('caterpro-user');
    if (!storedUser) return null;

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      window.localStorage.removeItem('caterpro-user');
      return null;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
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

  const logout = () => {
    window.localStorage.removeItem('caterpro-user');
    setUser(null);
    setProfileOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-orange-100 bg-white/95 shadow-sm backdrop-blur">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8" aria-label="Main navigation">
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
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 py-1.5 pl-1.5 pr-3 text-sm font-semibold text-gray-800 transition hover:border-orange-200"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <img
                  src={user.profileImage || '/profile-avatar.svg'}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover"
                />
                <span className="max-w-28 truncate">{user.name}</span>
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-3 w-52 rounded-xl border border-gray-100 bg-white p-2 shadow-xl" role="menu">
                  <Link href="/dashboard" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-orange-50 hover:text-orange-600" role="menuitem">
                    Dashboard
                  </Link>
                  <button type="button" onClick={logout} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50" role="menuitem">
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:text-orange-600">
                Login
              </Link>
              <Link href="/register" className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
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
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-orange-100 bg-white px-5 py-5 lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {navLinks.map((link) => (
              <Link key={link.label} href={link.href} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-gray-700 hover:bg-orange-50 hover:text-orange-600">
                {link.label}
              </Link>
            ))}

            <div className="mt-3 border-t border-gray-100 pt-4">
              {user ? (
                <>
                  <div className="mb-2 flex items-center gap-3 px-3 py-2">
                    <img src={user.profileImage || '/profile-avatar.svg'} alt="" className="h-10 w-10 rounded-full" />
                    <span className="font-semibold text-gray-800">{user.name}</span>
                  </div>
                  <Link href="/dashboard" className="block rounded-lg px-3 py-3 text-sm font-semibold text-gray-700 hover:bg-orange-50 hover:text-orange-600">
                    Dashboard
                  </Link>
                  <button type="button" onClick={logout} className="block w-full rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
                    Logout
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/login" className="rounded-lg border border-orange-200 px-4 py-3 text-center text-sm font-semibold text-gray-700">
                    Login
                  </Link>
                  <Link href="/register" className="rounded-lg bg-orange-500 px-4 py-3 text-center text-sm font-semibold text-white">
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
