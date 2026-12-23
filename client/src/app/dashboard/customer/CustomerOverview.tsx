'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { ColorfulBarChart, DonutChart } from '@/app/components/dashboard/DashboardCharts';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { authorizedFetch } from '@/app/lib/authorized-fetch';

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
          authorizedFetch('/api/bookings/my-bookings?limit=100', { cache: 'no-store' }),
          authorizedFetch('/api/payments/history?limit=100', { cache: 'no-store' }),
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
    <div className="space-y-3 sm:space-y-4">
      <section className="flex flex-col justify-between gap-2.5 rounded-xl bg-orange-600 p-3 text-white shadow-sm sm:flex-row sm:items-center sm:gap-3 sm:rounded-2xl sm:p-6">
        <div>
          <p className="text-[11px] font-medium text-orange-100 sm:text-xs">Customer Dashboard</p>
          <h2 className="mt-0.5 text-base font-bold sm:mt-1 sm:text-xl">Welcome back, {firstName}!</h2>
          <p className="mt-1 max-w-xl text-[11px] text-orange-50 sm:mt-1.5 sm:text-sm">
            Track your catering bookings, payments, and upcoming events from one place.
          </p>
        </div>
        <Link
          href="/packages"
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-orange-700 shadow-sm transition hover:bg-orange-50 sm:text-sm"
        >
          Browse Packages
        </Link>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-5" aria-label="Loading summary">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="h-20 animate-pulse rounded-xl border border-gray-200 bg-white sm:h-24" />
          ))}
        </div>
      ) : (
        <>
          <section aria-label="Booking summary">
            <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-5">
              {cards.map((stat, index) => (
                <div
                  key={stat.label}
                  className={`min-w-0 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:p-4 ${
                    index === cards.length - 1 ? 'col-span-2 xl:col-span-1' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 sm:items-center sm:gap-2">
                    <p className="text-[10px] font-medium leading-tight text-gray-500 sm:text-xs">{stat.label}</p>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-8 sm:w-8 sm:rounded-lg ${stat.iconClassName}`}>
                      <DashboardIcon name={stat.icon} className="h-3 w-3 sm:h-4 sm:w-4" />
                    </span>
                  </div>
                  <p className="mt-1.5 break-words text-base font-bold leading-tight text-gray-900 sm:mt-2 sm:text-xl">{stat.value}</p>
                  <p className="mt-0.5 hidden text-[11px] text-gray-400 sm:block">{stat.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-2 sm:gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 sm:text-base">Bookings by Status</h3>
                  <p className="text-[10px] text-gray-500 sm:text-xs">Distribution of your booking requests.</p>
                </div>
                <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600 sm:inline-flex">
                  Bar chart
                </span>
              </div>
              <ColorfulBarChart
                data={chartData}
                emptyMessage="No booking data to visualize yet."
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
                data={chartData}
                centerLabel="Bookings"
                emptyMessage="No booking data to visualize yet."
                ariaLabel="Booking status share donut chart"
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900 sm:text-base">Recent Bookings</h3>
                <p className="text-[11px] text-gray-500 sm:text-xs">Your latest booking requests and their current status.</p>
              </div>
              <Link href="/dashboard/customer/bookings" className="w-fit text-xs font-semibold text-orange-600 transition hover:text-orange-700 sm:text-sm">
                View all bookings
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <div className="p-6 text-center sm:p-10">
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
