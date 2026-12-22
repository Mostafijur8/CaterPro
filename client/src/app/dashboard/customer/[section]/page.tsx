import { notFound } from 'next/navigation';
import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { getDashboardNav } from '@/app/lib/dashboard-nav';

export default async function CustomerDashboardSectionPage({
  params,
}: PageProps<'/dashboard/customer/[section]'>) {
  const { section } = await params;
  await requireDashboardRole('CUSTOMER');

  const sectionPath = `/dashboard/customer/${section}`;
  const item = getDashboardNav('CUSTOMER').find((navItem) => navItem.href === sectionPath);

  if (!item) {
    notFound();
  }

  return (
    <DashboardPlaceholder
      title={item.label}
      description={`${item.label} will be available here. This customer dashboard section is currently a UI placeholder.`}
    />
  );
}
