import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import PagePlaceholder from '@/app/components/PagePlaceholder';
import { getAuth } from '@/app/lib/auth';
import { getDashboardPath, sanitizeRedirect } from '@/app/lib/auth-utils';

export default async function CustomerDashboardPage() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fdashboard');
  }

  const roleDashboard = getDashboardPath(session.user.role);
  if (roleDashboard !== '/dashboard') {
    redirect(sanitizeRedirect(roleDashboard) ?? '/dashboard');
  }

  return (
    <PagePlaceholder
      title="Customer Dashboard"
      description="Manage your bookings, quotations, and profile from one place."
    />
  );
}
