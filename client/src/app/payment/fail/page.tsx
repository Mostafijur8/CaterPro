'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import PayNowButton from '@/app/components/dashboard/PayNowButton';
import PaymentResultDetails, {
  isValidBookingId,
} from '@/app/components/payment/PaymentResultDetails';

type FailureOutcome = 'failed' | 'cancelled' | 'pending' | 'refunded';

const FAILURE_COPY: Record<
  FailureOutcome,
  {
    eyebrow: string;
    title: string;
    description: string;
    headerClass: string;
    iconClass: string;
    eyebrowClass: string;
    descriptionClass: string;
  }
> = {
  failed: {
    eyebrow: 'Payment failed',
    title: 'Payment could not be completed',
    description:
      'SSLCommerz could not complete this payment. Your booking has not been marked as paid, so you can try again securely.',
    headerClass: 'bg-gradient-to-br from-rose-600 to-red-600',
    iconClass: 'bg-white/15 ring-white/30',
    eyebrowClass: 'text-rose-100',
    descriptionClass: 'text-rose-50',
  },
  cancelled: {
    eyebrow: 'Payment cancelled',
    title: 'Checkout was cancelled',
    description:
      'You left the payment page before completing checkout. Your booking remains unpaid and you can pay whenever you are ready.',
    headerClass: 'bg-gradient-to-br from-amber-500 to-orange-600',
    iconClass: 'bg-white/15 ring-white/30',
    eyebrowClass: 'text-amber-50',
    descriptionClass: 'text-amber-50',
  },
  pending: {
    eyebrow: 'Payment pending',
    title: 'Verification is still pending',
    description:
      'We have not received final confirmation from SSLCommerz yet. Check your payment history again shortly before trying to pay again.',
    headerClass: 'bg-gradient-to-br from-sky-600 to-blue-600',
    iconClass: 'bg-white/15 ring-white/30',
    eyebrowClass: 'text-sky-100',
    descriptionClass: 'text-sky-50',
  },
  refunded: {
    eyebrow: 'Payment refunded',
    title: 'This payment was refunded',
    description:
      'This payment has been marked as refunded. Check your booking and payment history for the latest details.',
    headerClass: 'bg-gradient-to-br from-violet-600 to-purple-600',
    iconClass: 'bg-white/15 ring-white/30',
    eyebrowClass: 'text-violet-100',
    descriptionClass: 'text-violet-50',
  },
};

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700';
const SECONDARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50';

function normalizeOutcome(value: string | null): FailureOutcome {
  const normalized = (value ?? '').trim().toLowerCase();

  if (normalized === 'cancelled' || normalized === 'canceled') return 'cancelled';
  if (normalized === 'pending') return 'pending';
  if (normalized === 'refunded') return 'refunded';

  return 'failed';
}

function OutcomeIcon({ outcome }: { outcome: FailureOutcome }) {
  if (outcome === 'pending') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }

  if (outcome === 'refunded') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10a6 6 0 0 1 0 12h-1" />
      </svg>
    );
  }

  if (outcome === 'cancelled') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8"
      aria-hidden="true"
    >
      <path d="M12 3 2.8 19h18.4L12 3Z" />
      <path d="M12 9v4" />
      <path d="M12 16.5h.01" />
    </svg>
  );
}

function PaymentFailLoading() {
  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl animate-pulse rounded-3xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        Loading payment result...
      </div>
    </main>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<PaymentFailLoading />}>
      <PaymentFailContent />
    </Suspense>
  );
}

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const outcome = normalizeOutcome(searchParams.get('payment') ?? searchParams.get('status'));
  const copy = FAILURE_COPY[outcome];
  const bookingId = (searchParams.get('bookingId') ?? '').trim();
  const transactionId = (searchParams.get('transactionId') ?? '').trim().slice(0, 120);
  const hasValidBookingId = isValidBookingId(bookingId);
  const canRetry = hasValidBookingId && (outcome === 'failed' || outcome === 'cancelled');
  const [paymentError, setPaymentError] = useState('');

  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
          <div
            className={`px-6 py-8 text-center text-white sm:px-10 sm:py-10 ${copy.headerClass}`}
          >
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ring-1 ${copy.iconClass}`}
            >
              <OutcomeIcon outcome={outcome} />
            </div>
            <p
              className={`mt-4 text-xs font-semibold uppercase tracking-[0.18em] ${copy.eyebrowClass}`}
            >
              {copy.eyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{copy.title}</h1>
            <p
              className={`mx-auto mt-2 max-w-lg text-sm leading-6 ${copy.descriptionClass}`}
            >
              {copy.description}
            </p>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <PaymentResultDetails bookingId={bookingId} transactionId={transactionId} />

            {paymentError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                {paymentError}
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {canRetry && (
                <PayNowButton
                  bookingId={bookingId}
                  label="Try Payment Again"
                  onError={setPaymentError}
                  className="w-full sm:w-auto"
                />
              )}

              {hasValidBookingId && (
                <Link
                  href={`/dashboard/customer/bookings/${bookingId}`}
                  className={canRetry ? SECONDARY_BUTTON : PRIMARY_BUTTON}
                >
                  {outcome === 'pending' ? 'View Booking Status' : 'View Booking Details'}
                </Link>
              )}

              <Link
                href="/dashboard/customer/payments"
                className={hasValidBookingId ? SECONDARY_BUTTON : PRIMARY_BUTTON}
              >
                Payment History
              </Link>

              {!hasValidBookingId && (
                <Link href="/dashboard/customer/bookings" className={SECONDARY_BUTTON}>
                  My Bookings
                </Link>
              )}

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
