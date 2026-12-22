import { notFound } from 'next/navigation';
import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { getDashboardNav } from '@/app/lib/dashboard-nav';
import MyBookings from './MyBookings';
import ExplorePackages from './ExplorePackages';
import CustomerProfile from './CustomerProfile';
import CustomerPayments from './CustomerPayments';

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

  if (section === 'bookings') {
    return <MyBookings />;
  }

  if (section === 'packages') {
    return <ExplorePackages />;
  }

  if (section === 'profile') {
    return <CustomerProfile />;
  }

  if (section === 'payments') {
    return <CustomerPayments />;
  }

  return (
    <DashboardPlaceholder
      title={item.label}
      description={`${item.label} will be available here. This customer dashboard section is currently a UI placeholder.`}
    />
  );
}
