'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export default function AppShell({
  children,
  navbar,
  footer,
}: {
  children: ReactNode;
  navbar: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

  return (
    <>
      <span id="top" />
      {!isDashboard && navbar}
      {children}
      {!isDashboard && footer}
    </>
  );
}
