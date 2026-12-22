import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';

export default async function CateringManagerDashboardPage() {
  await requireDashboardRole('MANAGER');

  return (
    <DashboardPlaceholder
      title="Manager Overview"
      description="Manage your catering packages, booking requests, and events from one place."
    />
  );
}
