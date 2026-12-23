'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

  if (isDashboard) {
    return <>{children}</>;
  }

  return (
    <>
      <span id="top" />
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
