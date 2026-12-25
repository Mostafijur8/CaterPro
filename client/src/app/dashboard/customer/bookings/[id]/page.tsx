'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import DownloadQuotationButton, {
  isQuotationDownloadable,
} from '@/app/components/dashboard/DownloadQuotationButton';
import PayNowButton from '@/app/components/dashboard/PayNowButton';
import PaymentFeedback from '@/app/components/dashboard/PaymentFeedback';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import {
  formatCurrency,
  getPaymentBookingId,
  getPaymentHistory,
  isBookingAwaitingPayment,
  type PaymentRecord,
} from '@/app/lib/payment-api';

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
  awaitingPayment?: boolean;
  packageId?: { name: string; category: string; menuItems?: string[]; images?: string[] };
  packageSnapshot?: {
    name: string;
    category: string;
    pricePerPerson: number;
    minGuests: number;
    images?: string[];
  };
  managerId?: { name: string; email: string; phone?: string };
  createdAt?: string;
}

export default function CustomerBookingDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Loading booking details...
        </div>
      }
    >
      <CustomerBookingDetailsContent />
    </Suspense>
  );
}

function CustomerBookingDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const queryTransactionId = searchParams.get('transactionId')?.trim() || '';
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [latestPayment, setLatestPayment] = useState<PaymentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    if (!id) return;

    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const [bookingResponse, payments] = await Promise.all([
          authorizedFetch(`/api/bookings/${id}`, { cache: 'no-store' }),
          getPaymentHistory({ bookingId: id, limit: 100 }).catch(() => [] as PaymentRecord[]),
        ]);
        const result = (await bookingResponse.json().catch(() => null)) as {
          success?: boolean;
          message?: string;
          data?: BookingDetails;
        } | null;

        if (!bookingResponse.ok || !result?.success || !result.data) {
          throw new Error(result?.message || 'Could not load booking');
        }

        if (!active) return;

        setBooking(result.data);
        setLatestPayment(payments.find((payment) => getPaymentBookingId(payment) === id) ?? null);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load booking');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="animate-pulse rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        Loading booking details...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
        <p className="text-red-600">{error || 'Booking not found'}</p>
        <Link
          href="/dashboard/customer/bookings"
          className="mt-4 inline-block text-sm font-semibold text-orange-600 hover:text-orange-700"
        >
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const menuItems = booking.packageId?.menuItems ?? [];
  const awaitingPayment = isBookingAwaitingPayment(booking);
  const transactionId = latestPayment?.transactionId || queryTransactionId;
  const packageName =
    booking.packageSnapshot?.name || booking.packageId?.name || 'Catering booking';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard/customer/bookings"
          className="text-sm font-semibold text-orange-600 transition hover:text-orange-700"
        >
          ← Back to My Bookings
        </Link>
        <Link
          href="/dashboard/customer/payments"
          className="text-sm font-semibold text-orange-600 transition hover:text-orange-700"
        >
          Payment History →
        </Link>
      </div>

      <PaymentFeedback fallbackTransactionId={transactionId || undefined} />

      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm text-orange-100">Booking #{booking._id.slice(-8)}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{packageName}</h1>
        <p className="mt-2 text-sm text-orange-50">
          {booking.bookingStatus === 'Completed'
            ? 'Your event is complete. Review your booking summary and payment status below.'
            : awaitingPayment
              ? 'Your booking is confirmed. Complete your payment securely below.'
              : 'Review your event details and current booking status below.'}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-900">Event Information</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Event type</p>
              <p className="mt-1 font-semibold text-gray-900">{booking.eventType}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Event date</p>
              <p className="mt-1 font-semibold text-gray-900">
                {new Date(booking.eventDate).toLocaleString('en-BD')}
              </p>
            </div>
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Location</p>
              <p className="mt-1 font-semibold text-gray-900">{booking.eventLocation}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Guests</p>
              <p className="mt-1 font-semibold text-gray-900">{booking.guestCount}</p>
            </div>
          </div>

          {booking.specialRequirements && (
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Special requirements</p>
              <p className="mt-1 text-sm text-gray-700">{booking.specialRequirements}</p>
            </div>
          )}

          {menuItems.length > 0 && (
            <div>
              <h3 className="font-bold text-gray-900">Included Menu Items</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {menuItems.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-800"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-gray-900">Booking Summary</h2>
              <StatusBadge status={booking.bookingStatus} />
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <p className="flex justify-between gap-3">
                <span className="text-gray-500">Per person</span>
                <b className="text-gray-900">{formatCurrency(booking.pricePerPerson)}</b>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-gray-500">Guests</span>
                <b className="text-gray-900">{booking.guestCount}</b>
              </p>
              <p className="flex justify-between gap-3 border-t pt-3">
                <span className="text-gray-500">Total amount</span>
                <b className="text-lg text-orange-600">{formatCurrency(booking.totalAmount)}</b>
              </p>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">Payment status</span>
                <StatusBadge status={booking.paymentStatus} />
              </div>
              <div className="border-t pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Transaction ID
                </p>
                <p className="mt-1 break-all font-mono text-xs font-semibold text-gray-800">
                  {transactionId || 'Not available yet'}
                </p>
                {latestPayment?.gatewayTransactionId && (
                  <p className="mt-2 break-all text-xs text-gray-500">
                    Gateway ID:{' '}
                    <span className="font-mono font-semibold text-gray-700">
                      {latestPayment.gatewayTransactionId}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {isQuotationDownloadable(booking.bookingStatus) && (
              <DownloadQuotationButton
                bookingId={booking._id}
                onError={setPaymentError}
                className="mt-4 w-full"
              />
            )}

            {awaitingPayment && (
              <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3">
                <p className="text-xs leading-5 text-orange-900">
                  {booking.paymentStatus === 'Failed'
                    ? 'Your previous payment attempt did not complete. You can try again securely through SSLCommerz.'
                    : booking.bookingStatus === 'Completed'
                      ? 'Your event is complete. Pay the booking total securely through SSLCommerz to finish up.'
                      : 'Your booking is confirmed. Pay the booking total securely through SSLCommerz to complete payment.'}
                </p>
                <PayNowButton
                  bookingId={booking._id}
                  onError={setPaymentError}
                  className="mt-3 w-full"
                />
                <p className="mt-2 text-[11px] leading-4 text-orange-900/80">
                  Choose bKash, Nagad, card, or other payment options on the SSLCommerz checkout
                  page.
                </p>
              </div>
            )}

            {paymentError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {paymentError}
              </p>
            )}
          </section>

          {booking.managerId && (
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-gray-900">Catering Manager</h2>
              <p className="mt-3 font-semibold text-gray-900">{booking.managerId.name}</p>
              <p className="break-all text-sm text-gray-500">{booking.managerId.email}</p>
              {booking.managerId.phone && (
                <p className="mt-1 text-sm text-gray-500">{booking.managerId.phone}</p>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
