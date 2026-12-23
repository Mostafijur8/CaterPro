import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import BecomeManager from './BecomeManager';
import CustomerOverview from './CustomerOverview';

export default async function CustomerDashboardPage() {
  const session = await requireDashboardRole('CUSTOMER');
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="space-y-6">
      <BecomeManager />
      <CustomerOverview firstName={firstName} />
    </div>
  );
}
