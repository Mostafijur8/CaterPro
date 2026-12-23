'use client';

import { useEffect, useState } from 'react';
import DashboardIcon from '@/app/components/dashboard/icons';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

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
  isSuspicious?: boolean;
  adminNotes?: string;
  customerId?: { _id: string; name: string; email: string; phone?: string };
  managerId?: { _id: string; name: string; email: string; phone?: string };
  packageId?: { _id: string; name: string; category: string };
  packageSnapshot?: { name: string; category: string; pricePerPerson: number };
  createdAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

const API_URL = '';
const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'];
const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded'];

async function apiRequest<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_URL}${path}`, {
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

export default function ManageBookings() {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [managers, setManagers] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = useState('');
  const [managerId, setManagerId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [bookingStatus, setBookingStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [details, setDetails] = useState<BookingRecord | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ limit: '100' });
    if (search.trim()) params.set('search', search.trim());
    if (managerId) params.set('managerId', managerId);
    if (eventDate) params.set('eventDate', eventDate);
    if (paymentStatus) params.set('paymentStatus', paymentStatus);
    if (bookingStatus) params.set('status', bookingStatus);

    try {
      const [bookingResult, managerResult] = await Promise.all([
        apiRequest<BookingRecord[]>(`/api/bookings/manager?${params.toString()}`),
        apiRequest<Array<{ id: string; name: string }>>('/api/admin/users?role=MANAGER&limit=100'),
      ]);
      setBookings(bookingResult.data);
      setManagers(managerResult.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const updateStatus = async (booking: BookingRecord, nextStatus: string) => {
    const confirmed = await confirm({
      title: 'Change booking status?',
      message: `Booking #${booking._id.slice(-8)} will be marked as ${nextStatus}.`,
      confirmLabel: 'Update status',
      tone: nextStatus === 'Cancelled' || nextStatus === 'Rejected' ? 'danger' : 'default',
    });
    if (!confirmed) return;

    setBusyId(booking._id);
    setError('');
    setNotice('');
    try {
      await apiRequest<BookingRecord>(`/api/bookings/${booking._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ bookingStatus: nextStatus }),
      });
      setNotice('Booking status updated successfully.');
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
      setReviewNotes(result.data.adminNotes || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load booking details');
    } finally {
      setBusyId('');
    }
  };

  const markSuspicious = async (booking: BookingRecord, isSuspicious: boolean) => {
    const confirmed = await confirm({
      title: isSuspicious ? 'Mark booking as suspicious?' : 'Clear suspicious flag?',
      message: isSuspicious
        ? 'This booking will be flagged for fraud / issue review.'
        : 'This booking will no longer be flagged as suspicious.',
      confirmLabel: isSuspicious ? 'Mark suspicious' : 'Clear flag',
      tone: isSuspicious ? 'danger' : 'default',
    });
    if (!confirmed) return;

    setBusyId(booking._id);
    setError('');
    setNotice('');
    try {
      await apiRequest<BookingRecord>(`/api/bookings/${booking._id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ isSuspicious, adminNotes: reviewNotes }),
      });
      setNotice(isSuspicious ? 'Booking marked for suspicious activity review.' : 'Suspicious flag cleared.');
      await loadBookings();
      setDetails(null);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to review booking');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage All Bookings</h2>
        <p className="mt-2 text-sm text-orange-50">Review bookings, payments, status, and suspicious activity.</p>
      </section>

      {(error || notice) && (
        <div role={error ? 'alert' : 'status'} className={`rounded-xl border p-4 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{error || notice}</div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Customer name..." className="h-10 rounded-lg border border-gray-200 px-3 text-sm" />
          <select value={managerId} onChange={(event) => setManagerId(event.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm"><option value="">All managers</option>{managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}</select>
          <input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm" />
          <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm"><option value="">All payments</option>{PAYMENT_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
          <select value={bookingStatus} onChange={(event) => setBookingStatus(event.target.value)} className="h-10 rounded-lg border border-gray-200 px-3 text-sm"><option value="">All statuses</option>{BOOKING_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
          <button type="button" onClick={() => void loadBookings()} className="h-10 rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700">Apply Filters</button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center"><DashboardIcon name="calendar" className="mx-auto h-8 w-8 text-gray-300" /><p className="mt-3 font-semibold text-gray-700">No bookings found</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Booking</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Manager</th><th className="px-5 py-3">Event Date</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Booking</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {bookings.map((booking) => (
                  <tr key={booking._id} className={booking.isSuspicious ? 'bg-red-50/60' : 'hover:bg-gray-50/70'}>
                    <td className="px-5 py-4"><p className="font-semibold text-gray-900">{booking.packageSnapshot?.name || booking.packageId?.name || 'Catering booking'}</p><p className="mt-0.5 text-xs text-gray-400">#{booking._id.slice(-8)}</p></td>
                    <td className="px-5 py-4"><p className="font-medium text-gray-800">{booking.customerId?.name || 'Unknown'}</p><p className="text-xs text-gray-400">{booking.customerId?.email}</p></td>
                    <td className="px-5 py-4 text-gray-600">{booking.managerId?.name || 'Unknown'}</td>
                    <td className="px-5 py-4 text-gray-600">{new Date(booking.eventDate).toLocaleDateString('en-BD')}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">৳{booking.totalAmount.toLocaleString('en-BD')}</td>
                    <td className="px-5 py-4"><select aria-label="Booking status" value={booking.bookingStatus} disabled={busyId === booking._id} onChange={(event) => void updateStatus(booking, event.target.value)} className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs font-semibold">{BOOKING_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></td>
                    <td className="px-5 py-4"><StatusBadge status={booking.paymentStatus} /></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => void viewDetails(booking)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">Details</button>{booking.isSuspicious && <span className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700">Flagged</span>}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {details && (
        <div className="fixed inset-0 z-50 flex justify-end bg-gray-950/40" role="dialog" aria-modal="true">
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between"><div><h3 className="text-xl font-bold text-gray-900">Booking #{details._id.slice(-8)}</h3><p className="mt-1 text-sm text-gray-500">{details.eventType}</p></div><button type="button" onClick={() => setDetails(null)} className="text-sm font-semibold text-gray-500">Close</button></div>
            <div className="mt-6 space-y-3 rounded-xl border p-4 text-sm"><p><span className="text-gray-500">Package:</span> <b className="ml-2">{details.packageSnapshot?.name || details.packageId?.name}</b></p><p><span className="text-gray-500">Customer:</span> <b className="ml-2">{details.customerId?.name}</b></p><p><span className="text-gray-500">Manager:</span> <b className="ml-2">{details.managerId?.name}</b></p><p><span className="text-gray-500">Date:</span> <b className="ml-2">{new Date(details.eventDate).toLocaleString('en-BD')}</b></p><p><span className="text-gray-500">Location:</span> <b className="ml-2">{details.eventLocation}</b></p><p><span className="text-gray-500">Guests:</span> <b className="ml-2">{details.guestCount}</b></p><p><span className="text-gray-500">Amount:</span> <b className="ml-2">৳{details.totalAmount.toLocaleString('en-BD')}</b></p><p><span className="text-gray-500">Booking status:</span> <b className="ml-2">{details.bookingStatus}</b></p><p><span className="text-gray-500">Payment status:</span> <b className="ml-2">{details.paymentStatus}</b></p>{details.specialRequirements && <p className="border-t pt-3"><span className="text-gray-500">Requirements:</span> <span className="mt-1 block">{details.specialRequirements}</span></p>}</div>
            <div className="mt-6"><label className="text-sm font-semibold text-gray-700">Fraud / issue review notes<textarea value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} maxLength={2000} rows={4} className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label><div className="mt-3 flex gap-2">{details.isSuspicious ? <button type="button" onClick={() => void markSuspicious(details, false)} className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">Clear flag</button> : <button type="button" onClick={() => void markSuspicious(details, true)} className="rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">Mark suspicious</button>}</div></div>
          </aside>
        </div>
      )}
    </div>
  );
}
