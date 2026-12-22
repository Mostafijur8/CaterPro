import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import ManagerOverview from './ManagerOverview';

export default async function CateringManagerDashboardPage() {
  await requireDashboardRole('MANAGER');

  return <ManagerOverview />;
}
