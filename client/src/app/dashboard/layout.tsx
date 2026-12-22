import type { ReactNode } from 'react';
import DashboardShell from '@/app/components/dashboard/DashboardShell';
import { getDashboardSession } from '@/app/lib/dashboard-auth';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getDashboardSession();

  return (
    <DashboardShell
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
        role: session.user.role ?? 'CUSTOMER',
      }}
    >
      {children}
    </DashboardShell>
  );
}
