import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import PagePlaceholder from '@/app/components/PagePlaceholder';
import { getAuth } from '@/app/lib/auth';
import { getDashboardPath, sanitizeRedirect } from '@/app/lib/auth-utils';

export default async function CateringManagerDashboardPage() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fdashboard%2Fmanager');
  }

  if (session.user.role?.toUpperCase() !== 'MANAGER') {
    redirect(sanitizeRedirect(getDashboardPath(session.user.role)) ?? '/dashboard');
  }

  return (
    <PagePlaceholder
      title="Catering Manager Dashboard"
      description="Manage catering packages, bookings, and quotations."
    />
  );
}
