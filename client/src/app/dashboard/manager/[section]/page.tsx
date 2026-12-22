import { notFound } from 'next/navigation';
import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { getDashboardNav } from '@/app/lib/dashboard-nav';
import ManageBookingRequests from './ManageBookingRequests';

export default async function ManagerDashboardSectionPage({
  params,
}: PageProps<'/dashboard/manager/[section]'>) {
  const { section } = await params;
  await requireDashboardRole('MANAGER');

  const sectionPath = `/dashboard/manager/${section}`;
  const item = getDashboardNav('MANAGER').find((navItem) => navItem.href === sectionPath);

  if (!item) {
    notFound();
  }

  if (section === 'bookings') {
    return <ManageBookingRequests />;
  }

  return (
    <DashboardPlaceholder
      title={item.label}
      description={`${item.label} will be available here. This manager dashboard section is currently a UI placeholder.`}
    />
  );
}
