import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import PagePlaceholder from '@/app/components/PagePlaceholder';
import { getAuth } from '@/app/lib/auth';
import { getDashboardPath, sanitizeRedirect } from '@/app/lib/auth-utils';

export default async function AdminDashboardPage() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fdashboard%2Fadmin');
  }

  if (session.user.role?.toUpperCase() !== 'ADMIN') {
    redirect(sanitizeRedirect(getDashboardPath(session.user.role)) ?? '/dashboard');
  }

  return (
    <PagePlaceholder
      title="Admin Dashboard"
      description="Oversee users, managers, packages, and platform activity."
    />
  );
}
