'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

interface BookingDetails {
  _id: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  specialRequirements: string;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  packageId?: { name: string; category: string; menuItems?: string[]; images?: string[] };
  packageSnapshot?: { name: string; category: string; pricePerPerson: number; minGuests: number; images?: string[] };
  managerId?: { name: string; email: string; phone?: string };
  createdAt?: string;
}

export default function CustomerBookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    void fetch(`/api/bookings/${id}`, { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Could not load booking');
        setBooking(result.data);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load booking'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">Loading booking details...</div>;
  if (error || !booking) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-600">{error || 'Booking not found'}</p>
        <Link href="/dashboard/customer/bookings" className="mt-4 inline-block text-sm font-semibold text-orange-600">Back to My Bookings</Link>
      </div>
    );
  }

  const menuItems = booking.packageId?.menuItems ?? [];

  return (
    <div className="space-y-6">
      <Link href="/dashboard/customer/bookings" className="text-sm font-semibold text-orange-600">← Back to My Bookings</Link>
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm text-orange-100">Booking #{booking._id.slice(-8)}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{booking.packageSnapshot?.name || booking.packageId?.name}</h1>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-900">Event Information</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Event type</p><p className="mt-1 font-semibold">{booking.eventType}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Event date</p><p className="mt-1 font-semibold">{new Date(booking.eventDate).toLocaleString('en-BD')}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Location</p><p className="mt-1 font-semibold">{booking.eventLocation}</p></div>
            <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Guests</p><p className="mt-1 font-semibold">{booking.guestCount}</p></div>
          </div>
          {booking.specialRequirements && <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Special requirements</p><p className="mt-1 text-sm text-gray-700">{booking.specialRequirements}</p></div>}

          {menuItems.length > 0 && (
            <div>
              <h3 className="font-bold text-gray-900">Included Menu Items</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{menuItems.map((item) => <li key={item} className="rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-800">{item}</li>)}</ul>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-gray-900">Booking Summary</h2>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex justify-between"><span className="text-gray-500">Per person</span><b>৳{booking.pricePerPerson.toLocaleString('en-BD')}</b></p>
              <p className="flex justify-between"><span className="text-gray-500">Guests</span><b>{booking.guestCount}</b></p>
              <p className="flex justify-between border-t pt-3"><span className="text-gray-500">Total amount</span><b className="text-lg text-orange-600">৳{booking.totalAmount.toLocaleString('en-BD')}</b></p>
              <p className="flex justify-between"><span className="text-gray-500">Booking status</span><b>{booking.bookingStatus}</b></p>
              <p className="flex justify-between"><span className="text-gray-500">Payment status</span><b>{booking.paymentStatus}</b></p>
            </div>
          </section>

          {booking.managerId && (
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-gray-900">Catering Manager</h2>
              <p className="mt-3 font-semibold">{booking.managerId.name}</p>
              <p className="text-sm text-gray-500">{booking.managerId.email}</p>
              {booking.managerId.phone && <p className="mt-1 text-sm text-gray-500">{booking.managerId.phone}</p>}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
