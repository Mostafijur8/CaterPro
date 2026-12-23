'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { ColorfulBarChart, DonutChart } from '@/app/components/dashboard/DashboardCharts';
import StatusBadge from '@/app/components/dashboard/StatusBadge';

interface BookingRecord {
  _id: string;
  packageSnapshot?: { name: string };
  packageId?: { name: string };
  eventDate: string;
  guestCount: number;
  totalAmount: number;
  bookingStatus: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
  paymentStatus: string;
}

interface PaymentRecord {
  amount: number;
  paymentStatus: string;
}

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'] as const;

export default function CustomerOverview({ firstName }: { firstName: string }) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [bookingsRes, paymentsRes] = await Promise.all([
          fetch('/api/bookings/my-bookings?limit=100', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/payments/history?limit=100', { credentials: 'include', cache: 'no-store' }),
        ]);
        const [bookingsJson, paymentsJson] = await Promise.all([
          bookingsRes.json(),
          paymentsRes.json(),
        ]);
        if (!bookingsRes.ok || !bookingsJson.success) {
          throw new Error(bookingsJson.message || 'Could not load bookings');
        }
        setBookings(bookingsJson.data);
        setPayments(paymentsJson.success ? paymentsJson.data : []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load overview');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const stats = useMemo(() => {
    const paid = payments
      .filter((item) => item.paymentStatus === 'Paid')
      .reduce((sum, item) => sum + item.amount, 0);
    return {
      total: bookings.length,
      pending: bookings.filter((item) => item.bookingStatus === 'Pending').length,
      confirmed: bookings.filter((item) => item.bookingStatus === 'Confirmed').length,
      completed: bookings.filter((item) => item.bookingStatus === 'Completed').length,
      paid,
    };
  }, [bookings, payments]);

  const cards: { label: string; value: string; hint: string; icon: DashboardIconName; iconClassName: string }[] = [
    { label: 'Total Bookings', value: String(stats.total), hint: 'All-time bookings', icon: 'calendar', iconClassName: 'bg-orange-50 text-orange-600' },
    { label: 'Pending Requests', value: String(stats.pending), hint: 'Awaiting confirmation', icon: 'clock', iconClassName: 'bg-amber-50 text-amber-600' },
    { label: 'Confirmed Bookings', value: String(stats.confirmed), hint: 'Upcoming events', icon: 'checkCircle', iconClassName: 'bg-blue-50 text-blue-600' },
    { label: 'Completed Events', value: String(stats.completed), hint: 'Successfully delivered', icon: 'flag', iconClassName: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Amount Paid', value: `৳${stats.paid.toLocaleString('en-BD')}`, hint: 'Lifetime payments', icon: 'wallet', iconClassName: 'bg-purple-50 text-purple-600' },
  ];

  const chartData = BOOKING_STATUSES.map((status) => ({
    label: status,
    value: bookings.filter((item) => item.bookingStatus === status).length,
  }));
  const recentBookings = bookings.slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-5 rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {firstName}!</h2>
          <p className="mt-2 max-w-xl text-sm text-orange-50">
            Track your catering bookings, payments, and upcoming events from one place.
          </p>
        </div>
        <Link
          href="/packages"
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-orange-700 shadow-sm transition hover:bg-orange-50"
        >
          Browse Packages
        </Link>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5" aria-label="Loading summary">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl border border-gray-200 bg-white" />
          ))}
        </div>
      ) : (
        <>
          <section aria-label="Booking summary">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
              {cards.map((stat, index) => (
                <div
                  key={stat.label}
                  className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 ${
                    index === cards.length - 1 ? 'col-span-2 xl:col-span-1' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 sm:items-center sm:gap-3">
                    <p className="text-xs font-medium leading-snug text-gray-500 sm:text-sm">{stat.label}</p>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${stat.iconClassName}`}>
                      <DashboardIcon name={stat.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
                    </span>
                  </div>
                  <p className="mt-3 text-xl font-bold text-gray-900 sm:text-2xl">{stat.value}</p>
                  <p className="mt-1 text-xs text-gray-400">{stat.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Bookings by Status</h3>
                  <p className="text-sm text-gray-500">Distribution of your booking requests.</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
                  Bar chart
                </span>
              </div>
              <ColorfulBarChart
                data={chartData}
                emptyMessage="No booking data to visualize yet."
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
                data={chartData}
                centerLabel="Bookings"
                emptyMessage="No booking data to visualize yet."
                ariaLabel="Booking status share donut chart"
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Recent Bookings</h3>
                <p className="text-sm text-gray-500">Your latest booking requests and their current status.</p>
              </div>
              <Link href="/dashboard/customer/bookings" className="w-fit text-sm font-semibold text-orange-600 transition hover:text-orange-700">
                View all bookings
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <div className="p-10 text-center">
                <DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-3 font-semibold text-gray-700">No bookings yet</p>
                <p className="mt-1 text-sm text-gray-500">Browse packages and submit your first booking request.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <th className="px-5 py-3">Booking</th>
                      <th className="px-5 py-3">Event Date</th>
                      <th className="px-5 py-3">Guests</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentBookings.map((booking) => (
                      <tr key={booking._id} className="transition hover:bg-gray-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {booking.packageSnapshot?.name || booking.packageId?.name || 'Catering booking'}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">#{booking._id.slice(-8)}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                          {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">{booking.guestCount} guests</td>
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                          ৳{booking.totalAmount.toLocaleString('en-BD')}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={booking.bookingStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
