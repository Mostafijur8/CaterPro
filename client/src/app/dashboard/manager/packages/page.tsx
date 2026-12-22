import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import ManagePackages from './ManagePackages';

export default async function ManagerPackagesPage() {
  await requireDashboardRole('MANAGER');

  return <ManagePackages />;
}
