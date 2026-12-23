import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import AdminProfile from './AdminProfile';

export default async function AdminProfilePage() {
  await requireDashboardRole('ADMIN');

  return <AdminProfile />;
}
