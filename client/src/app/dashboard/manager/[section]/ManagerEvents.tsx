'use client';

import { useEffect, useState } from 'react';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

interface Booking {
  _id: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  totalAmount: number;
  bookingStatus: 'Confirmed' | 'Completed';
  paymentStatus: string;
  customerId?: { name: string; email: string; phone?: string };
  packageSnapshot?: { name: string };
  packageId?: { name: string };
}

export default function ManagerEvents() {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [status, setStatus] = useState('Confirmed');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/bookings/manager?status=${status}&limit=100`, { credentials: 'include', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not load events');
      setBookings(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [status]);

  const completeEvent = async (booking: Booking) => {
    const confirmed = await confirm({
      title: 'Mark event as Completed?',
      message: 'This will mark the booking as completed and allow the customer to pay.',
      confirmLabel: 'Mark completed',
    });
    if (!confirmed) return;
    setBusyId(booking._id);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${booking._id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingStatus: 'Completed' }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not complete event');
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Could not complete event');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Manager Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Confirmed & Completed Events</h2>
      </section>
      <div className="flex gap-2">
        {['Confirmed', 'Completed'].map((item) => (
          <button key={item} type="button" onClick={() => setStatus(item)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${status === item ? 'bg-orange-600 text-white' : 'border border-gray-200 bg-white text-gray-700'}`}>{item}</button>
        ))}
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? <p className="p-6 text-sm text-gray-500">Loading events...</p> : bookings.length === 0 ? <p className="p-10 text-center text-sm text-gray-500">No {status.toLowerCase()} events found.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Event</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Guests</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-gray-100">{bookings.map((booking) => (
                <tr key={booking._id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-4"><p className="font-semibold text-gray-900">{booking.packageSnapshot?.name || booking.packageId?.name}</p><p className="text-xs text-gray-400">{booking.eventLocation}</p></td>
                  <td className="px-5 py-4"><p className="font-medium">{booking.customerId?.name}</p><p className="text-xs text-gray-400">{booking.customerId?.email}</p></td>
                  <td className="px-5 py-4 text-gray-600">{new Date(booking.eventDate).toLocaleDateString('en-BD')}</td>
                  <td className="px-5 py-4 text-gray-600">{booking.guestCount}</td>
                  <td className="px-5 py-4 font-semibold">৳{booking.totalAmount.toLocaleString('en-BD')}</td>
                  <td className="px-5 py-4 text-right">{status === 'Confirmed' ? <button type="button" disabled={busyId === booking._id} onClick={() => void completeEvent(booking)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Mark Completed</button> : <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Completed</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
