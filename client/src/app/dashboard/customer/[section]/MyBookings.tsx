'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardIcon from '@/app/components/dashboard/icons';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';
import { authorizedFetch } from '@/app/lib/authorized-fetch';

interface BookingRecord {
  _id: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  specialRequirements: string;
  totalAmount: number;
  bookingStatus: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  managerId?: { name: string; email: string; phone?: string };
  packageId?: { name: string; category: string };
  packageSnapshot?: { name: string; category: string; pricePerPerson: number };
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
    throw new Error((result as (ApiResponse<T> & { message?: string }) | null)?.message || 'Request failed');
  }

  return result;
}

export default function MyBookings() {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<BookingRecord | null>(null);
  const [busyId, setBusyId] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({ limit: '100' });
      if (status) params.set('status', status);
      const result = await apiRequest<BookingRecord[]>(
        `/api/bookings/my-bookings?${params.toString()}`,
      );
      setBookings(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const viewDetails = async (booking: BookingRecord) => {
    setError('');

    try {
      const result = await apiRequest<BookingRecord>(`/api/bookings/${booking._id}`);
      setDetails(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load booking details');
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
      await loadBookings();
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
          Track your catering requests, event details, and payment status.
        </p>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <h3 className="break-words text-base font-bold leading-tight text-gray-900 sm:text-lg">Booking History</h3>
            <p className="text-sm text-gray-500">{bookings.length} bookings</p>
          </div>
          <div className="flex min-w-0 gap-2">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-9 min-w-0 flex-1 rounded-lg border border-gray-200 px-2 text-[13px] sm:h-10 sm:flex-none sm:px-3 sm:text-sm"
            >
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={() => void loadBookings()}
              className="h-9 shrink-0 rounded-xl bg-orange-600 px-3 text-[13px] font-semibold text-white hover:bg-orange-700 sm:h-10 sm:px-4 sm:text-sm"
            >
              Filter
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No bookings found</p>
          </div>
        ) : (
          <>
          <div className="hidden md:block md:overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Package</th>
                  <th className="px-5 py-3">Manager</th>
                  <th className="px-5 py-3">Event Date</th>
                  <th className="px-5 py-3">Guests</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {booking.packageSnapshot?.name || booking.packageId?.name}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        #{booking._id.slice(-8)}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {booking.managerId?.name || 'Unknown'}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {new Date(booking.eventDate).toLocaleDateString('en-BD')}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{booking.guestCount}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">
                      ৳{booking.totalAmount.toLocaleString('en-BD')}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={booking.bookingStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={booking.paymentStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/customer/bookings/${booking._id}`}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"
                        >
                          View
                        </Link>
                        {booking.bookingStatus === 'Pending' && (
                          <button
                            type="button"
                            disabled={busyId === booking._id}
                            onClick={() => void cancelBooking(booking)}
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-gray-100 md:hidden">
            {bookings.map((booking) => (
              <article key={booking._id} className="min-w-0 p-3 sm:p-4">
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-bold leading-snug text-gray-900">
                      {booking.packageSnapshot?.name || booking.packageId?.name || 'Catering package'}
                    </p>
                    <p className="mt-1 break-all text-[11px] leading-4 text-gray-400">
                      Booking #{booking._id.slice(-8)}
                    </p>
                  </div>
                  <StatusBadge status={booking.bookingStatus} />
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
                    <dt className="text-gray-400">Amount</dt>
                    <dd className="mt-0.5 break-words font-bold leading-4 text-gray-900">
                      ৳{booking.totalAmount.toLocaleString('en-BD')}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-gray-400">Payment</dt>
                    <dd className="mt-1">
                      <StatusBadge status={booking.paymentStatus} />
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}`}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-[12px] font-semibold text-gray-700"
                  >
                    View
                  </Link>
                  {booking.bookingStatus === 'Pending' && (
                    <button
                      type="button"
                      disabled={busyId === booking._id}
                      onClick={() => void cancelBooking(booking)}
                      className="rounded-lg bg-red-50 px-3 py-1.5 text-[12px] font-semibold text-red-700 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          </>
        )}
      </section>

      {details && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-gray-950/40"
          role="dialog"
          aria-modal="true"
        >
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Booking #{details._id.slice(-8)}
                </h3>
                <p className="mt-1 text-sm text-gray-500">{details.eventType}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetails(null)}
                className="text-sm font-semibold text-gray-500"
              >
                Close
              </button>
            </div>

            <div className="mt-6 space-y-3 rounded-xl border p-4 text-sm">
              <p><span className="text-gray-500">Package:</span> <b className="ml-2">{details.packageSnapshot?.name || details.packageId?.name}</b></p>
              <p><span className="text-gray-500">Manager:</span> <b className="ml-2">{details.managerId?.name}</b></p>
              <p><span className="text-gray-500">Event date:</span> <b className="ml-2">{new Date(details.eventDate).toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Location:</span> <b className="ml-2">{details.eventLocation}</b></p>
              <p><span className="text-gray-500">Guests:</span> <b className="ml-2">{details.guestCount}</b></p>
              <p><span className="text-gray-500">Amount:</span> <b className="ml-2">৳{details.totalAmount.toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Booking status:</span> <b className="ml-2">{details.bookingStatus}</b></p>
              <p><span className="text-gray-500">Payment status:</span> <b className="ml-2">{details.paymentStatus}</b></p>
              {details.specialRequirements && (
                <p className="border-t pt-3">
                  <span className="text-gray-500">Requirements:</span>
                  <span className="mt-1 block">{details.specialRequirements}</span>
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
