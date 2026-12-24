'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import PaymentResultDetails, {
  isValidBookingId,
} from '@/app/components/payment/PaymentResultDetails';

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700';
const SECONDARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50';

function PaymentSuccessLoading() {
  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl animate-pulse rounded-3xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        Loading payment result...
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentSuccessLoading />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const bookingId = (searchParams.get('bookingId') ?? '').trim();
  const transactionId = (searchParams.get('transactionId') ?? '').trim().slice(0, 120);
  const hasValidBookingId = isValidBookingId(bookingId);

  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <section className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
          <div className="bg-gradient-to-br from-emerald-600 to-teal-600 px-6 py-8 text-center text-white sm:px-10 sm:py-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <path d="m5 12.5 4.2 4.2L19 7" />
              </svg>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              Payment successful
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Payment confirmed</h1>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-emerald-50">
              SSLCommerz verified your payment and your booking has been marked as paid.
              Thank you for choosing CaterPro.
            </p>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <PaymentResultDetails bookingId={bookingId} transactionId={transactionId} />

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link
                href={
                  hasValidBookingId
                    ? `/dashboard/customer/bookings/${bookingId}`
                    : '/dashboard/customer/bookings'
                }
                className={PRIMARY_BUTTON}
              >
                {hasValidBookingId ? 'View Booking Details' : 'View My Bookings'}
              </Link>
              <Link href="/dashboard/customer/payments" className={SECONDARY_BUTTON}>
                Payment History
              </Link>
              <Link href="/packages" className={SECONDARY_BUTTON}>
                Browse Packages
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
