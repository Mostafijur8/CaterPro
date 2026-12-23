'use client';

import { useEffect, useState } from 'react';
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
  customerId?: { name: string; email: string; phone?: string };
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
    headers: {
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error((result as (ApiResponse<T> & { message?: string }) | null)?.message || 'Request failed');
  }

  return result;
}

export default function ManageBookingRequests() {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [details, setDetails] = useState<BookingRecord | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({ limit: '100' });
      if (status) params.set('status', status);
      const result = await apiRequest<BookingRecord[]>(`/api/bookings/manager?${params.toString()}`);
      setBookings(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const updateBookingStatus = async (booking: BookingRecord, action: 'accept' | 'reject') => {
    const confirmed = await confirm({
      title: action === 'accept' ? 'Accept booking request?' : 'Reject booking request?',
      message:
        action === 'accept'
          ? 'The customer will be notified that this booking is confirmed.'
          : 'The customer will be notified that this booking request was rejected.',
      confirmLabel: action === 'accept' ? 'Accept booking' : 'Reject booking',
      tone: action === 'accept' ? 'default' : 'danger',
    });
    if (!confirmed) return;

    setBusyId(booking._id);
    setError('');
    setNotice('');

    try {
      await apiRequest<BookingRecord>(`/api/bookings/${booking._id}/${action}`, {
        method: 'PATCH',
      });
      setNotice(`Booking ${action === 'accept' ? 'confirmed' : 'rejected'} successfully.`);
      await loadBookings();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to update booking');
    } finally {
      setBusyId('');
    }
  };

  const viewDetails = async (booking: BookingRecord) => {
    setBusyId(booking._id);
    setError('');

    try {
      const result = await apiRequest<BookingRecord>(`/api/bookings/${booking._id}`);
      setDetails(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load booking details');
    } finally {
      setBusyId('');
    }
  };

  const term = search.trim().toLowerCase();
  const visibleBookings = term
    ? bookings.filter((booking) =>
        `${booking.packageSnapshot?.name || booking.packageId?.name || ''} ${booking.customerId?.name || ''} ${booking.customerId?.email || ''} ${booking._id}`
          .toLowerCase()
          .includes(term),
      )
    : bookings;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Manager Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Booking Requests</h2>
        <p className="mt-2 text-sm text-orange-50">
          Review customer bookings for your catering packages.
        </p>
      </section>

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm ${
            error
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {error || notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">My Booking Requests</h3>
            <p className="text-sm text-gray-500">{visibleBookings.length} bookings</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or package..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-56"
            />
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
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
              className="h-10 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Filter
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading booking requests...</p>
        ) : visibleBookings.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No booking requests found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Event Date</th>
                  <th className="px-5 py-3">Guests</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visibleBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {booking.packageSnapshot?.name || booking.packageId?.name}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        #{booking._id.slice(-8)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{booking.customerId?.name}</p>
                      <p className="text-xs text-gray-400">{booking.customerId?.email}</p>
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
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void viewDetails(booking)}
                          disabled={busyId === booking._id}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"
                        >
                          Details
                        </button>
                        {booking.bookingStatus === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void updateBookingStatus(booking, 'accept')}
                              disabled={busyId === booking._id}
                              className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => void updateBookingStatus(booking, 'reject')}
                              disabled={busyId === booking._id}
                              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              <p><span className="text-gray-500">Customer:</span> <b className="ml-2">{details.customerId?.name}</b></p>
              <p><span className="text-gray-500">Date:</span> <b className="ml-2">{new Date(details.eventDate).toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Location:</span> <b className="ml-2">{details.eventLocation}</b></p>
              <p><span className="text-gray-500">Guests:</span> <b className="ml-2">{details.guestCount}</b></p>
              <p><span className="text-gray-500">Amount:</span> <b className="ml-2">৳{details.totalAmount.toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Payment:</span> <b className="ml-2">{details.paymentStatus}</b></p>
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
