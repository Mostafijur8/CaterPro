import { headers } from 'next/headers';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { fetchPrivateApi } from '@/app/lib/server-api';
import BecomeManager, { type ManagerApplication } from './BecomeManager';
import CustomerOverview, {
  type BookingRecord,
  type PaymentRecord,
} from './CustomerOverview';

interface ManagerApplicationStatus {
  role: string;
  application: ManagerApplication | null;
}

export default async function CustomerDashboardPage() {
  const session = await requireDashboardRole('CUSTOMER');
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';
  const cookie = (await headers()).get('cookie');

  const [bookingsResult, paymentsResult, applicationResult] = await Promise.allSettled([
    fetchPrivateApi<BookingRecord[]>('/api/bookings/my-bookings?limit=100', cookie),
    fetchPrivateApi<PaymentRecord[]>('/api/payments/history?limit=100', cookie),
    fetchPrivateApi<ManagerApplicationStatus>('/api/manager-applications/mine', cookie),
  ]);

  const bookings = bookingsResult.status === 'fulfilled' ? (bookingsResult.value.data ?? []) : [];
  const payments = paymentsResult.status === 'fulfilled' ? (paymentsResult.value.data ?? []) : [];
  const loadError =
    bookingsResult.status === 'rejected'
      ? bookingsResult.reason instanceof Error
        ? bookingsResult.reason.message
        : 'Could not load overview'
      : '';
  const applicationStatus =
    applicationResult.status === 'fulfilled' ? applicationResult.value.data : null;

  return (
    <div className="space-y-6">
      <BecomeManager
        initialRole={applicationStatus?.role ?? ''}
        initialApplication={applicationStatus?.application ?? null}
      />
      <CustomerOverview
        firstName={firstName}
        initialBookings={bookings}
        initialPayments={payments}
        initialError={loadError}
      />
    </div>
  );
}
