'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import StatusBadge from '@/app/components/dashboard/StatusBadge';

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    void fetch(`/api/bookings/${id}`, { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Could not load booking');
        setBooking(result.data);
      })
      .catch((loadError) =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load booking'),
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
        <div className="mx-auto max-w-5xl" aria-label="Loading booking details">
          <div className="h-4 w-36 animate-pulse rounded bg-gray-200" />
          <div className="card mt-6 h-36 animate-pulse" />
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="card h-48 animate-pulse" />
            <div className="card h-48 animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffbf7] px-5 py-16 text-center">
        <p className="eyebrow">Booking details</p>
        <p className="text-sm font-medium text-red-600">{error || 'Booking not found'}</p>
        <Link href="/dashboard/customer/bookings" className="btn btn-primary">
          Back to My Bookings
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard/customer/bookings" className="text-sm font-semibold text-orange-700 transition-colors hover:text-orange-800">
          ← Back to My Bookings
        </Link>

        <section className="card mt-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Booking #{booking._id.slice(-8)}</p>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {booking.packageSnapshot?.name || booking.packageId?.name || 'Catering Booking'}
              </h1>
            </div>
            <StatusBadge status={booking.bookingStatus} />
          </div>
        </section>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <section className="card p-6">
            <h2 className="font-bold text-gray-900">Event Information</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Date</dt>
                <dd className="text-right font-semibold text-gray-900">
                  {new Date(booking.eventDate).toLocaleString('en-BD')}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Location</dt>
                <dd className="text-right font-semibold text-gray-900">{booking.eventLocation}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Guests</dt>
                <dd className="font-semibold text-gray-900">{booking.guestCount}</dd>
              </div>
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="font-bold text-gray-900">Amount &amp; Status</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Per person</dt>
                <dd className="font-semibold text-gray-900">৳{booking.pricePerPerson}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Total</dt>
                <dd className="text-lg font-bold text-orange-700">৳{booking.totalAmount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Booking</dt>
                <dd><StatusBadge status={booking.bookingStatus} /></dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Payment</dt>
                <dd><StatusBadge status={booking.paymentStatus} /></dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
