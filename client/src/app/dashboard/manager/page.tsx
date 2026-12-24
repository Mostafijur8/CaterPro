import { headers } from 'next/headers';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { fetchPrivateApi } from '@/app/lib/server-api';
import { isBookingAwaitingPayment } from '@/app/lib/payment-api';
import ManagerOverview, { type ManagerStats } from './ManagerOverview';

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'];

interface ManagerBookingRow {
  bookingStatus: string;
  paymentStatus: string;
  awaitingPayment?: boolean;
}

interface ManagerPaymentRow {
  status?: string;
  paymentStatus?: string;
  amount: number;
}

export default async function CateringManagerDashboardPage() {
  await requireDashboardRole('MANAGER');
  const cookie = (await headers()).get('cookie');

  const [packagesResult, bookingsResult, paymentsResult] = await Promise.allSettled([
    fetchPrivateApi<unknown[]>('/api/packages?mine=true&includeInactive=true&limit=100', cookie),
    fetchPrivateApi<ManagerBookingRow[]>('/api/bookings/manager?limit=100', cookie),
    fetchPrivateApi<ManagerPaymentRow[]>('/api/payments?limit=100', cookie),
  ]);

  let stats: ManagerStats | null = null;
  let loadError = '';

  if (packagesResult.status === 'rejected') {
    loadError =
      packagesResult.reason instanceof Error
        ? packagesResult.reason.message
        : 'Could not load packages';
  } else if (bookingsResult.status === 'rejected') {
    loadError =
      bookingsResult.reason instanceof Error
        ? bookingsResult.reason.message
        : 'Could not load bookings';
  } else {
    const packages = packagesResult.value.data ?? [];
    const bookingRows = bookingsResult.value.data ?? [];
    const paymentRows =
      paymentsResult.status === 'fulfilled' ? (paymentsResult.value.data ?? []) : [];

    stats = {
      packages: packages.length,
      requests: bookingRows.filter((item) => item.bookingStatus === 'Pending').length,
      confirmed: bookingRows.filter((item) => item.bookingStatus === 'Confirmed').length,
      completed: bookingRows.filter((item) => item.bookingStatus === 'Completed').length,
      awaitingPayment: bookingRows.filter((item) => isBookingAwaitingPayment(item)).length,
      revenue: paymentRows
        .filter((item) => (item.status ?? item.paymentStatus) === 'Paid')
        .reduce((sum, item) => sum + item.amount, 0),
      byStatus: BOOKING_STATUSES.map((status) => ({
        label: status,
        value: bookingRows.filter((item) => item.bookingStatus === status).length,
      })),
    };
  }

  return <ManagerOverview stats={stats} initialError={loadError} />;
}
