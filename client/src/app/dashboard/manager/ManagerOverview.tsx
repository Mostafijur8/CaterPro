'use client';

import { useEffect, useState } from 'react';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { ColorfulBarChart, DonutChart } from '@/app/components/dashboard/DashboardCharts';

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
          fetch('/api/packages?mine=true&includeInactive=true&limit=100', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/bookings/manager?limit=100', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/payments?limit=100', { credentials: 'include', cache: 'no-store' }),
        ]);
        const [packages, bookings, payments] = await Promise.all([
          packagesRes.json(),
          bookingsRes.json(),
          paymentsRes.json(),
        ]);
        if (!packages.success) throw new Error(packages.message || 'Could not load packages');
        if (!bookings.success) throw new Error(bookings.message || 'Could not load bookings');

        const bookingRows = bookings.data as Array<{ bookingStatus: string; paymentStatus: string }>;
        const paymentRows = payments.success
          ? (payments.data as Array<{ paymentStatus: string; amount: number }>)
          : [];

        setStats({
          packages: packages.data.length,
          requests: bookingRows.filter((item) => item.bookingStatus === 'Pending').length,
          confirmed: bookingRows.filter((item) => item.bookingStatus === 'Confirmed').length,
          completed: bookingRows.filter((item) => item.bookingStatus === 'Completed').length,
          awaitingPayment: bookingRows.filter(
            (item) => item.bookingStatus === 'Completed' && item.paymentStatus !== 'Paid',
          ).length,
          revenue: paymentRows
            .filter((item) => item.paymentStatus === 'Paid')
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
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Manager Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manager Overview</h2>
        <p className="mt-2 text-sm text-orange-50">Manage your packages, bookings, events, and revenue.</p>
      </section>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : !stats ? (
        <div className="space-y-6" aria-label="Loading overview">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-28 animate-pulse rounded-2xl border border-gray-200 bg-white" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-6" aria-label="Manager summary">
            {cards.map((card) => (
              <div key={card.label} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-gray-500 sm:text-sm">{card.label}</p>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.className}`}>
                    <DashboardIcon name={card.icon} className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold text-gray-900 sm:text-2xl">{card.value}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Bookings by Status</h3>
                  <p className="text-sm text-gray-500">Overview of your booking request pipeline.</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
                  Bar chart
                </span>
              </div>
              <ColorfulBarChart
                data={stats.byStatus}
                emptyMessage="No bookings yet to visualize."
                ariaLabel="Bookings by status bar chart"
              />
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Booking Status Share</h3>
                  <p className="text-sm text-gray-500">Share of each booking status.</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-600">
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
