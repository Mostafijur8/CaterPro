'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';

interface PendingBooking {
  _id?: string;
  packageId?: string | { _id?: string };
  packageSnapshot?: { name?: string };
}

interface BookingPanelProps {
  packageId: string;
  packageName: string;
  pricePerPerson: number;
  minGuests: number;
}

function getBookingPackageId(booking: PendingBooking): string {
  if (typeof booking.packageId === 'string') return booking.packageId;
  return booking.packageId?._id ?? '';
}

function getMinimumEventDate() {
  return new Date(Date.now() + 86400000).toISOString().split('T')[0];
}

export default function BookingPanel({
  packageId,
  packageName,
  pricePerPerson,
  minGuests,
}: BookingPanelProps) {
  const router = useRouter();
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [booking, setBooking] = useState({
    eventType: '',
    eventDate: '',
    eventLocation: '',
    guestCount: '',
    specialRequirements: '',
  });
  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(null);
  const [pendingChecking, setPendingChecking] = useState(false);
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const minEventDate = getMinimumEventDate();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const loadPendingBooking = async () => {
      setPendingChecking(true);
      try {
        const response = await fetch('/api/bookings/my-bookings?status=Pending&limit=100', {
          credentials: 'include',
          cache: 'no-store',
        });
        const result = await response.json().catch(() => null);
        if (
          !cancelled &&
          response.ok &&
          result?.success &&
          Array.isArray(result.data)
        ) {
          const matchingBooking = (result.data as PendingBooking[]).find(
            (bookingItem) => getBookingPackageId(bookingItem) === packageId,
          );
          setPendingBooking(matchingBooking ?? null);
        }
      } catch {
        // If the check fails, server-side enforcement still blocks duplicate bookings.
      } finally {
        if (!cancelled) setPendingChecking(false);
      }
    };

    void loadPendingBooking();
    return () => {
      cancelled = true;
    };
  }, [userId, packageId]);

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    const guestCount = Number(booking.guestCount);
    if (!Number.isInteger(guestCount) || guestCount < minGuests) {
      setBookingError(`Minimum ${minGuests} guests are required.`);
      return;
    }

    const eventDate = new Date(`${booking.eventDate}T12:00:00`);
    if (Number.isNaN(eventDate.getTime()) || eventDate.getTime() <= Date.now()) {
      setBookingError('Event date must be in the future.');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId,
          eventType: booking.eventType.trim(),
          eventDate: eventDate.toISOString(),
          eventLocation: booking.eventLocation.trim(),
          guestCount,
          specialRequirements: booking.specialRequirements.trim(),
        }),
      });
      const result = await response.json().catch(() => null);

      if (response.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(`/packages/${packageId}`)}`);
        return;
      }

      if (response.status === 409) {
        setPendingBooking((current) => current ?? ({} as PendingBooking));
      }

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || 'Could not create booking.');
      }

      setBookingSuccess('Booking submitted successfully. Payment will be available after confirmation.');
      setPendingBooking(result.data as PendingBooking);
      setBookingOpen(false);
      setBooking({
        eventType: '',
        eventDate: '',
        eventLocation: '',
        guestCount: '',
        specialRequirements: '',
      });
    } catch (bookingError) {
      setBookingError(
        bookingError instanceof Error ? bookingError.message : 'Could not create booking.',
      );
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <>
      {bookingSuccess && (
        <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
          {bookingSuccess}
        </p>
      )}

      {pendingBooking ? (
        <>
          <button
            type="button"
            aria-disabled="true"
            title="Booking is locked until the manager confirms your pending booking."
            onClick={(event) => event.preventDefault()}
            className="btn btn-primary mt-6 w-full cursor-not-allowed opacity-60"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m5.6 5.6 12.8 12.8" />
            </svg>
            Booking Locked
          </button>
          <p
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 sm:text-sm"
          >
            <svg
              className="mt-0.5 h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m5.6 5.6 12.8 12.8" />
            </svg>
            <span>
              You already have a pending booking for this package waiting for manager
              confirmation. You can book this package again once the manager confirms the
              current booking. Other packages are still available to book.{' '}
              <Link
                href="/dashboard/customer/bookings"
                className="font-semibold text-amber-900 underline underline-offset-2 transition hover:text-orange-700"
              >
                View my bookings
              </Link>
            </span>
          </p>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setBookingOpen(true)}
          disabled={pendingChecking}
          className="btn btn-primary mt-6 w-full"
        >
          {pendingChecking ? 'Checking booking status...' : 'Book This Package'}
        </button>
      )}

      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-form-title"
          onClick={() => {
            if (!bookingLoading) setBookingOpen(false);
          }}
        >
          <form
            onSubmit={submitBooking}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-form-title" className="text-lg font-bold text-gray-900">
                  Book {packageName}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Estimated amount: ৳
                  {(pricePerPerson * Math.max(Number(booking.guestCount) || minGuests, minGuests)).toLocaleString('en-BD')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="btn btn-ghost btn-sm"
              >
                Close
              </button>
            </div>

            {bookingError && (
              <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {bookingError}
              </p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Event Type
                <input
                  value={booking.eventType}
                  onChange={(event) => setBooking({ ...booking, eventType: event.target.value })}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Wedding, Birthday..."
                  className="input mt-1.5 font-normal"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Event Date
                <input
                  type="date"
                  value={booking.eventDate}
                  onChange={(event) => setBooking({ ...booking, eventDate: event.target.value })}
                  required
                  min={minEventDate}
                  className="input mt-1.5 font-normal"
                />
              </label>
            </div>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Event Location
              <input
                value={booking.eventLocation}
                onChange={(event) => setBooking({ ...booking, eventLocation: event.target.value })}
                required
                minLength={2}
                maxLength={255}
                placeholder="Venue or address"
                className="input mt-1.5 font-normal"
              />
            </label>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Number of Guests
              <input
                type="number"
                value={booking.guestCount}
                onChange={(event) => setBooking({ ...booking, guestCount: event.target.value })}
                required
                min={minGuests}
                className="input mt-1.5 font-normal"
              />
              <span className="mt-1 block text-xs text-gray-400">Minimum {minGuests} guests</span>
            </label>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Special Requirements
              <textarea
                value={booking.specialRequirements}
                onChange={(event) => setBooking({ ...booking, specialRequirements: event.target.value })}
                maxLength={2000}
                rows={4}
                placeholder="Dietary requirements or setup requests"
                className="input mt-1.5 h-auto w-full py-2.5 font-normal"
              />
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button type="submit" disabled={bookingLoading} className="btn btn-primary">
                {bookingLoading ? 'Submitting...' : 'Submit Booking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
