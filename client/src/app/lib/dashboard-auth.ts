import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './auth';
import { getDashboardPath } from './auth-utils';
import { normalizeDashboardRole, type DashboardRole } from './dashboard-nav';

export async function getDashboardSession() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fdashboard');
  }

  return session;
}

export async function requireDashboardRole(role: DashboardRole) {
  const session = await getDashboardSession();
  const currentRole = normalizeDashboardRole(session.user.role);

  if (currentRole !== role) {
    redirect(getDashboardPath(currentRole));
  }

  return session;
}
