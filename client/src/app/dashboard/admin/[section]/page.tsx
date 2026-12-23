import { notFound } from 'next/navigation';
import DashboardPlaceholder from '@/app/components/dashboard/DashboardPlaceholder';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { getDashboardNav } from '@/app/lib/dashboard-nav';
import ManageManagers from './ManageManagers';
import ManageCustomers from './ManageCustomers';
import ManagePackages from './ManagePackages';
import ManageCategories from './ManageCategories';
import ManageBookings from './ManageBookings';
import ManageTransactions from './ManageTransactions';
import AdminProfile from '../profile/AdminProfile';

export default async function AdminDashboardSectionPage({
  params,
}: PageProps<'/dashboard/admin/[section]'>) {
  const { section } = await params;
  await requireDashboardRole('ADMIN');

  const sectionPath = `/dashboard/admin/${section}`;
  const item = getDashboardNav('ADMIN').find((navItem) => navItem.href === sectionPath);

  if (!item) {
    notFound();
  }

  if (section === 'managers') {
    return <ManageManagers />;
  }

  if (section === 'customers') {
    return <ManageCustomers />;
  }

  if (section === 'packages') {
    return <ManagePackages />;
  }

  if (section === 'categories') {
    return <ManageCategories />;
  }

  if (section === 'bookings') {
    return <ManageBookings />;
  }

  if (section === 'transactions') {
    return <ManageTransactions />;
  }

  if (section === 'profile') {
    return <AdminProfile />;
  }

  return (
    <DashboardPlaceholder
      title={item.label}
      description={`${item.label} will be available here. This admin dashboard section is currently a UI placeholder.`}
    />
  );
}
