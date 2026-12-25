'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DownloadQuotationButton, {
  isQuotationDownloadable,
} from '@/app/components/dashboard/DownloadQuotationButton';
import DashboardIcon from '@/app/components/dashboard/icons';
import PayNowButton from '@/app/components/dashboard/PayNowButton';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { formatCurrency, isBookingAwaitingPayment } from '@/app/lib/payment-api';

interface BookingRecord {
  _id: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  specialRequirements: string;
  pricePerPerson?: number;
  totalAmount: number;
  bookingStatus: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  awaitingPayment?: boolean;
  managerId?: { name: string; email: string; phone?: string };
  packageId?: { name: string; category: string };
  packageSnapshot?: { name: string; category: string; pricePerPerson?: number };
  createdAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

async function apiRequest<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const response = await authorizedFetch(path, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
  });
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error(
      (result as (ApiResponse<T> & { message?: string }) | null)?.message || 'Request failed',
    );
  }

  return result;
}

async function fetchBookingsByStatus(statusFilter: string): Promise<BookingRecord[]> {
  const params = new URLSearchParams({ limit: '100' });

  if (statusFilter === 'awaiting') {
    params.set('awaitingPayment', 'true');
  } else if (statusFilter) {
    params.set('status', statusFilter);
  }

  const result = await apiRequest<BookingRecord[]>(
    `/api/bookings/my-bookings?${params.toString()}`,
  );
  return result.data;
}

function getPerPersonPrice(booking: BookingRecord) {
  return booking.pricePerPerson ?? booking.packageSnapshot?.pricePerPerson ?? 0;
}

function BookingPaymentStatus({ booking }: { booking: BookingRecord }) {
  return <StatusBadge status={booking.paymentStatus} />;
}

export default function MyBookings() {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await fetchBookingsByStatus(status);
        if (active) setBookings(data);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load bookings');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [status]);

  const refreshBookings = async () => {
    setLoading(true);
    setError('');

    try {
      setBookings(await fetchBookingsByStatus(status));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (booking: BookingRecord) => {
    const confirmed = await confirm({
      title: 'Cancel booking request?',
      message: 'This pending booking request will be cancelled. This action cannot be undone.',
      confirmLabel: 'Cancel booking',
      cancelLabel: 'Keep booking',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusyId(booking._id);
    setError('');

    try {
      await apiRequest<BookingRecord>(`/api/bookings/${booking._id}/cancel`, {
        method: 'PATCH',
      });
      await refreshBookings();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Could not cancel booking');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">My Bookings</h2>
        <p className="mt-2 text-sm text-orange-50">
          Track your catering requests, event details, and pay confirmed bookings securely online
          via SSLCommerz (bKash, Nagad, cards &amp; more).
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <h3 className="break-words text-base font-bold leading-tight text-gray-900 sm:text-lg">
              Booking History
            </h3>
            <p className="text-sm text-gray-500">{bookings.length} bookings</p>
          </div>
          <div className="flex min-w-0 gap-2">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setLoading(true);
                setError('');
              }}
              className="h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-[13px] outline-none focus:border-orange-400 sm:h-10 sm:flex-none sm:px-3 sm:text-sm"
            >
              <option value="">All statuses</option>
              <option value="awaiting">Unpaid</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={() => void refreshBookings()}
              disabled={loading}
              className="h-9 shrink-0 rounded-xl bg-orange-600 px-3 text-[13px] font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60 sm:h-10 sm:px-4 sm:text-sm"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4 sm:p-6" aria-label="Loading bookings">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-12 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No bookings found</p>
            <p className="mt-1 text-sm text-gray-500">
              {status === 'awaiting'
                ? 'There are no unpaid confirmed or completed bookings.'
                : 'Try changing the filter or browse packages to make a booking.'}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block md:overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Package</th>
                    <th className="px-5 py-3">Manager</th>
                    <th className="px-5 py-3">Event Date</th>
                    <th className="px-5 py-3">Guests</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bookings.map((booking) => {
                    const awaiting = isBookingAwaitingPayment(booking);

                    return (
                      <tr key={booking._id} className="hover:bg-gray-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {booking.packageSnapshot?.name ||
                              booking.packageId?.name ||
                              'Catering package'}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">#{booking._id.slice(-8)}</p>
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {booking.managerId?.name || 'Unknown'}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                          {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                        </td>
                        <td className="px-5 py-4 text-gray-600">{booking.guestCount}</td>
                        <td className="px-5 py-4">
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
                          <BookingPaymentStatus booking={booking} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Link
                              href={`/dashboard/customer/bookings/${booking._id}`}
                              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                            >
                              View
                            </Link>
                            {isQuotationDownloadable(booking.bookingStatus) && (
                              <DownloadQuotationButton
                                bookingId={booking._id}
                                label="PDF"
                                variant="compact"
                                onError={setError}
                              />
                            )}
                            {awaiting && (
                              <PayNowButton bookingId={booking._id} onError={setError} />
                            )}
                            {booking.bookingStatus === 'Pending' && (
                              <button
                                type="button"
                                disabled={busyId === booking._id}
                                onClick={() => void cancelBooking(booking)}
                                className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-gray-100 md:hidden">
              {bookings.map((booking) => {
                const awaiting = isBookingAwaitingPayment(booking);

                return (
                  <article key={booking._id} className="min-w-0 p-3 sm:p-4">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[13px] font-bold leading-snug text-gray-900">
                          {booking.packageSnapshot?.name ||
                            booking.packageId?.name ||
                            'Catering package'}
                        </p>
                        <p className="mt-1 break-all text-[11px] leading-4 text-gray-400">
                          Booking #{booking._id.slice(-8)}
                        </p>
                      </div>
                      <StatusBadge status={booking.bookingStatus} className="shrink-0" />
                    </div>

                    <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
                      <div className="min-w-0">
                        <dt className="text-gray-400">Manager</dt>
                        <dd className="mt-0.5 break-words font-medium leading-4 text-gray-700">
                          {booking.managerId?.name || 'Unknown'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Event date</dt>
                        <dd className="mt-0.5 break-words font-medium leading-4 text-gray-700">
                          {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Guests</dt>
                        <dd className="mt-0.5 font-medium text-gray-700">{booking.guestCount}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Per person</dt>
                        <dd className="mt-0.5 break-words font-medium text-gray-700">
                          {formatCurrency(getPerPersonPrice(booking))}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Total amount</dt>
                        <dd className="mt-0.5 break-words font-bold leading-4 text-gray-900">
                          {formatCurrency(booking.totalAmount)}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Payment</dt>
                        <dd className="mt-1">
                          <BookingPaymentStatus booking={booking} />
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <Link
                        href={`/dashboard/customer/bookings/${booking._id}`}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-[12px] font-semibold text-gray-700 transition hover:bg-gray-50"
                      >
                        View
                      </Link>
                      {isQuotationDownloadable(booking.bookingStatus) && (
                        <DownloadQuotationButton
                          bookingId={booking._id}
                          label="PDF"
                          variant="compact"
                          onError={setError}
                        />
                      )}
                      {awaiting && <PayNowButton bookingId={booking._id} onError={setError} />}
                      {booking.bookingStatus === 'Pending' && (
                        <button
                          type="button"
                          disabled={busyId === booking._id}
                          onClick={() => void cancelBooking(booking)}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-[12px] font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
