'use client';

import { useEffect, useState } from 'react';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { ColorfulBarChart, DonutChart } from '@/app/components/dashboard/DashboardCharts';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { isBookingAwaitingPayment } from '@/app/lib/payment-api';

interface Stats {
  packages: number;
  requests: number;
  confirmed: number;
  completed: number;
  awaitingPayment: number;
  revenue: number;
  byStatus: { label: string; value: number }[];
}

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'];

export default function ManagerOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const [packagesRes, bookingsRes, paymentsRes] = await Promise.all([
          authorizedFetch('/api/packages?mine=true&includeInactive=true&limit=100', { cache: 'no-store' }),
          authorizedFetch('/api/bookings/manager?limit=100', { cache: 'no-store' }),
          authorizedFetch('/api/payments?limit=100', { cache: 'no-store' }),
        ]);
        const [packages, bookings, payments] = await Promise.all([
          packagesRes.json(),
          bookingsRes.json(),
          paymentsRes.json(),
        ]);
        if (!packages.success) throw new Error(packages.message || 'Could not load packages');
        if (!bookings.success) throw new Error(bookings.message || 'Could not load bookings');

        const bookingRows = bookings.data as Array<{
          bookingStatus: string;
          paymentStatus: string;
          awaitingPayment?: boolean;
        }>;
        const paymentRows = payments.success
          ? (payments.data as Array<{ status?: string; paymentStatus?: string; amount: number }>)
          : [];

        setStats({
          packages: packages.data.length,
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
        });
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load overview');
      }
    })();
  }, []);

  const cards: Array<{ label: string; value: string; icon: DashboardIconName; className: string }> = stats
    ? [
        { label: 'Catering Packages', value: String(stats.packages), icon: 'box', className: 'bg-purple-50 text-purple-600' },
        { label: 'Booking Requests', value: String(stats.requests), icon: 'calendar', className: 'bg-amber-50 text-amber-600' },
        { label: 'Confirmed Bookings', value: String(stats.confirmed), icon: 'checkCircle', className: 'bg-blue-50 text-blue-600' },
        { label: 'Completed Events', value: String(stats.completed), icon: 'flag', className: 'bg-emerald-50 text-emerald-600' },
        { label: 'Awaiting Payment', value: String(stats.awaitingPayment), icon: 'clock', className: 'bg-rose-50 text-rose-600' },
        { label: 'Received Revenue', value: `৳${stats.revenue.toLocaleString('en-BD')}`, icon: 'wallet', className: 'bg-orange-50 text-orange-600' },
      ]
    : [];

  return (
    <div className="space-y-3 sm:space-y-4">
      <section className="rounded-xl bg-orange-600 p-3 text-white shadow-sm sm:rounded-2xl sm:p-6">
        <p className="text-[11px] font-medium text-orange-100 sm:text-xs">Manager Dashboard</p>
        <h2 className="mt-0.5 text-base font-bold sm:mt-1 sm:text-xl">Manager Overview</h2>
        <p className="mt-1 text-[11px] text-orange-50 sm:mt-1.5 sm:text-sm">Manage your packages, bookings, events, and revenue.</p>
      </section>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 sm:p-3">{error}</p>
      ) : !stats ? (
        <div className="space-y-3 sm:space-y-4" aria-label="Loading overview">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-20 animate-pulse rounded-xl border border-gray-200 bg-white sm:h-24" />
            ))}
          </div>
          <div className="h-40 animate-pulse rounded-xl border border-gray-200 bg-white sm:h-48" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-6" aria-label="Manager summary">
            {cards.map((card) => (
              <div key={card.label} className="min-w-0 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:p-4">
                <div className="flex items-start justify-between gap-1 sm:items-center sm:gap-2">
                  <p className="text-[10px] font-medium leading-tight text-gray-500 sm:text-xs">{card.label}</p>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-8 sm:w-8 sm:rounded-lg ${card.className}`}>
                    <DashboardIcon name={card.icon} className="h-3 w-3 sm:h-4 sm:w-4" />
                  </span>
                </div>
                <p className="mt-1.5 break-words text-base font-bold leading-tight text-gray-900 sm:mt-2 sm:text-xl">{card.value}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-2 sm:gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 sm:text-base">Bookings by Status</h3>
                  <p className="text-[10px] text-gray-500 sm:text-xs">Overview of your booking request pipeline.</p>
                </div>
                <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600 sm:inline-flex">
                  Bar chart
                </span>
              </div>
              <ColorfulBarChart
                data={stats.byStatus}
                emptyMessage="No bookings yet to visualize."
                ariaLabel="Bookings by status bar chart"
              />
            </div>
            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 sm:text-base">Booking Status Share</h3>
                  <p className="text-[10px] text-gray-500 sm:text-xs">Share of each booking status.</p>
                </div>
                <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 sm:inline-flex">
                  Donut chart
                </span>
              </div>
              <DonutChart
                data={stats.byStatus}
                centerLabel="Bookings"
                emptyMessage="No bookings yet to visualize."
                ariaLabel="Booking status share donut chart"
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
