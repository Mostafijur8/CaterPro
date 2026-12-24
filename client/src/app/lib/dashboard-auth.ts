import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './auth';
import { getDashboardPath } from './auth-utils';
import { normalizeDashboardRole, type DashboardRole } from './dashboard-nav';

// Layout and page components both resolve the dashboard session in the same
// request. React request memoization ensures Better Auth runs only once.
const getRequestSession = cache(async () => {
  const auth = await getAuth();
  return auth.api.getSession({ headers: await headers() });
});

export async function getDashboardSession() {
  const session = await getRequestSession();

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
