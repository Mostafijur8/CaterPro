'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { ColorfulBarChart, DonutChart } from '@/app/components/dashboard/DashboardCharts';
import PayNowButton from '@/app/components/dashboard/PayNowButton';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { formatCurrency, isBookingAwaitingPayment } from '@/app/lib/payment-api';

interface BookingRecord {
  _id: string;
  packageSnapshot?: { name?: string; pricePerPerson?: number };
  packageId?: { name?: string };
  eventType?: string;
  eventDate: string;
  guestCount: number;
  pricePerPerson?: number;
  totalAmount: number;
  bookingStatus: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  awaitingPayment?: boolean;
  managerId?: { name?: string };
}

interface PaymentRecord {
  amount: number;
  status?: string;
  paymentStatus?: string;
}

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'] as const;

function getPerPersonPrice(booking: BookingRecord) {
  return booking.pricePerPerson ?? booking.packageSnapshot?.pricePerPerson ?? 0;
}

export default function CustomerOverview({ firstName }: { firstName: string }) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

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
        if (!active) return;
        setBookings(bookingsJson.data);
        setPayments(paymentsJson.success ? paymentsJson.data : []);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load overview');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const awaitingPaymentBookings = useMemo(
    () => bookings.filter((booking) => isBookingAwaitingPayment(booking)),
    [bookings],
  );

  const stats = useMemo(() => {
    const paid = payments
      .filter((item) => (item.status ?? item.paymentStatus) === 'Paid')
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      total: bookings.length,
      pending: bookings.filter((item) => item.bookingStatus === 'Pending').length,
      confirmed: bookings.filter((item) => item.bookingStatus === 'Confirmed').length,
      completed: bookings.filter((item) => item.bookingStatus === 'Completed').length,
      awaitingPayment: awaitingPaymentBookings.length,
      paid,
    };
  }, [awaitingPaymentBookings.length, bookings, payments]);

  const cards: {
    label: string;
    value: string;
    hint: string;
    icon: DashboardIconName;
    iconClassName: string;
  }[] = [
    {
      label: 'Total Bookings',
      value: String(stats.total),
      hint: 'All-time bookings',
      icon: 'calendar',
      iconClassName: 'bg-orange-50 text-orange-600',
    },
    {
      label: 'Pending Requests',
      value: String(stats.pending),
      hint: 'Awaiting confirmation',
      icon: 'clock',
      iconClassName: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Confirmed Bookings',
      value: String(stats.confirmed),
      hint: 'Upcoming events',
      icon: 'checkCircle',
      iconClassName: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Completed Events',
      value: String(stats.completed),
      hint: 'Successfully delivered',
      icon: 'flag',
      iconClassName: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Awaiting Payment',
      value: String(stats.awaitingPayment),
      hint: 'Completed, unpaid',
      icon: 'wallet',
      iconClassName: 'bg-orange-50 text-orange-600',
    },
    {
      label: 'Total Amount Paid',
      value: formatCurrency(stats.paid),
      hint: 'Lifetime payments',
      icon: 'receipt',
      iconClassName: 'bg-purple-50 text-purple-600',
    },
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
          <h2 className="mt-0.5 text-base font-bold sm:mt-1 sm:text-xl">
            Welcome back, {firstName}!
          </h2>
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
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 sm:p-3 sm:text-sm"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6"
          aria-label="Loading summary"
        >
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-xl border border-gray-200 bg-white sm:h-24"
            />
          ))}
        </div>
      ) : (
        <>
          <section aria-label="Booking summary">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6">
              {cards.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-0 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:p-4"
                >
                  <div className="flex items-start justify-between gap-1 sm:items-center sm:gap-2">
                    <p className="text-[10px] font-medium leading-tight text-gray-500 sm:text-xs">
                      {stat.label}
                    </p>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-8 sm:w-8 sm:rounded-lg ${stat.iconClassName}`}
                    >
                      <DashboardIcon name={stat.icon} className="h-3 w-3 sm:h-4 sm:w-4" />
                    </span>
                  </div>
                  <p className="mt-1.5 break-words text-sm font-bold leading-tight text-gray-900 sm:mt-2 sm:text-lg xl:text-xl">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 hidden text-[11px] text-gray-400 sm:block">{stat.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <section
            aria-label="Awaiting payment"
            className="rounded-xl border border-orange-200 bg-orange-50/60 p-3 shadow-sm sm:rounded-2xl sm:p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 sm:text-base">Awaiting Payment</h3>
                <p className="mt-0.5 text-[11px] text-gray-500 sm:text-xs">
                  Completed bookings waiting for payment. Pay securely through SSLCommerz.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200">
                  {awaitingPaymentBookings.length} awaiting
                </span>
                <Link
                  href="/dashboard/customer/payments"
                  className="text-xs font-semibold text-orange-700 transition hover:text-orange-800"
                >
                  Payment history
                </Link>
              </div>
            </div>

            {awaitingPaymentBookings.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-orange-200 bg-white/70 p-4 text-xs text-gray-500 sm:text-sm">
                No completed bookings are awaiting payment right now.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {awaitingPaymentBookings.map((booking) => (
                  <article
                    key={booking._id}
                    className="flex min-w-0 flex-col rounded-xl border border-orange-100 bg-white p-3 shadow-sm sm:p-4"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold leading-snug text-gray-900 sm:text-base">
                          {booking.packageSnapshot?.name ||
                            booking.packageId?.name ||
                            'Catering package'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-500 sm:text-xs">
                          {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                          {booking.managerId?.name ? ` · ${booking.managerId.name}` : ''}
                        </p>
                      </div>
                      <StatusBadge status="Awaiting Payment" className="shrink-0" />
                    </div>

                    <dl className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-orange-50/70 p-2.5 text-center sm:p-3">
                      <div className="min-w-0">
                        <dt className="text-[10px] font-medium uppercase tracking-wide text-gray-400 sm:text-[11px]">
                          Guests
                        </dt>
                        <dd className="mt-0.5 text-sm font-bold text-gray-900">
                          {booking.guestCount}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[10px] font-medium uppercase tracking-wide text-gray-400 sm:text-[11px]">
                          Per person
                        </dt>
                        <dd className="mt-0.5 break-words text-sm font-bold text-gray-900">
                          {formatCurrency(getPerPersonPrice(booking))}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[10px] font-medium uppercase tracking-wide text-gray-400 sm:text-[11px]">
                          Total
                        </dt>
                        <dd className="mt-0.5 break-words text-sm font-bold text-orange-700">
                          {formatCurrency(booking.totalAmount)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      <Link
                        href={`/dashboard/customer/bookings/${booking._id}`}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                      >
                        View Booking
                      </Link>
                      <PayNowButton bookingId={booking._id} onError={setError} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-2 sm:gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 sm:text-base">
                    Bookings by Status
                  </h3>
                  <p className="text-[10px] text-gray-500 sm:text-xs">
                    Distribution of your booking requests.
                  </p>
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
                  <h3 className="text-xs font-bold text-gray-900 sm:text-base">
                    Booking Status Share
                  </h3>
                  <p className="text-[10px] text-gray-500 sm:text-xs">
                    Share of each booking status.
                  </p>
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
                <p className="text-[11px] text-gray-500 sm:text-xs">
                  Your latest booking requests and their current status.
                </p>
              </div>
              <Link
                href="/dashboard/customer/bookings"
                className="w-fit text-xs font-semibold text-orange-600 transition hover:text-orange-700 sm:text-sm"
              >
                View all bookings
              </Link>
            </div>
            {recentBookings.length === 0 ? (
              <div className="p-6 text-center sm:p-10">
                <DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-3 font-semibold text-gray-700">No bookings yet</p>
                <p className="mt-1 text-sm text-gray-500">
                  Browse packages and submit your first booking request.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <th className="px-5 py-3">Booking</th>
                      <th className="px-5 py-3">Event Date</th>
                      <th className="px-5 py-3">Guests</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Booking Status</th>
                      <th className="px-5 py-3">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentBookings.map((booking) => {
                      const awaiting = isBookingAwaitingPayment(booking);

                      return (
                        <tr key={booking._id} className="transition hover:bg-gray-50/70">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900">
                              {booking.packageSnapshot?.name ||
                                booking.packageId?.name ||
                                'Catering booking'}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-400">
                              #{booking._id.slice(-8)}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                            {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                            {booking.guestCount} guests
                          </td>
                          <td className="whitespace-nowrap px-5 py-4">
                            <p className="font-semibold text-gray-900">
                              {formatCurrency(booking.totalAmount)}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {formatCurrency(getPerPersonPrice(booking))} / person
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={booking.bookingStatus} />
                          </td>
                          <td className="px-5 py-4">
                            {awaiting ? (
                              <div className="flex flex-col items-start gap-1">
                                <StatusBadge status="Awaiting Payment" />
                                <span className="text-[11px] text-gray-500">
                                  Payment: {booking.paymentStatus}
                                </span>
                              </div>
                            ) : (
                              <StatusBadge status={booking.paymentStatus} />
                            )}
                          </td>
                        </tr>
                      );
                    })}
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
