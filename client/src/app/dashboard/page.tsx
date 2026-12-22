import { redirect } from 'next/navigation';
import { getDashboardSession } from '@/app/lib/dashboard-auth';
import { getDashboardPath } from '@/app/lib/auth-utils';

export default async function DashboardPage() {
  const session = await getDashboardSession();
  redirect(getDashboardPath(session.user.role));
}
