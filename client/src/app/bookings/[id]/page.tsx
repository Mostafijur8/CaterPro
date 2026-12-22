'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

interface BookingDetails {
  _id: string;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: string;
  paymentStatus: string;
  packageSnapshot?: { name: string };
  packageId?: { name: string };
}

export default function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    void fetch(`/api/bookings/${id}`, { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Could not load booking');
        setBooking(result.data);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load booking'));
  }, [id]);

  if (error) return <main className="p-10 text-center"><p className="text-red-600">{error}</p><Link href="/dashboard/customer/bookings" className="mt-4 inline-block font-semibold text-orange-600">My Bookings</Link></main>;
  if (!booking) return <main className="p-10 text-center text-gray-500">Loading booking details...</main>;

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <Link href="/dashboard/customer/bookings" className="text-sm font-semibold text-orange-600">← Back to My Bookings</Link>
      <section className="mt-6 rounded-3xl bg-gradient-to-r from-orange-600 to-orange-500 p-7 text-white"><p className="text-sm text-orange-100">Booking #{booking._id.slice(-8)}</p><h1 className="mt-1 text-3xl font-bold">{booking.packageSnapshot?.name || booking.packageId?.name}</h1></section>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold">Event Information</h2>
          <dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-gray-500">Date</dt><dd className="font-semibold">{new Date(booking.eventDate).toLocaleString('en-BD')}</dd></div><div className="flex justify-between"><dt className="text-gray-500">Location</dt><dd className="font-semibold">{booking.eventLocation}</dd></div><div className="flex justify-between"><dt className="text-gray-500">Guests</dt><dd className="font-semibold">{booking.guestCount}</dd></div></dl>
        </section>
        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold">Amount & Status</h2>
          <dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-gray-500">Per person</dt><dd className="font-semibold">৳{booking.pricePerPerson}</dd></div><div className="flex justify-between"><dt className="text-gray-500">Total</dt><dd className="text-lg font-bold text-orange-600">৳{booking.totalAmount}</dd></div><div className="flex justify-between"><dt className="text-gray-500">Booking</dt><dd className="font-semibold">{booking.bookingStatus}</dd></div><div className="flex justify-between"><dt className="text-gray-500">Payment</dt><dd className="font-semibold">{booking.paymentStatus}</dd></div></dl>
        </section>
      </div>
    </main>
  );
}
