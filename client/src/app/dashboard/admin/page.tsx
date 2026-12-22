import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';

export default async function AdminDashboardPage() {
  await requireDashboardRole('ADMIN');

  return (
    <DashboardPlaceholder
      title="Admin Overview"
      description="Oversee users, managers, packages, and platform activity from one central dashboard."
    />
  );
}
