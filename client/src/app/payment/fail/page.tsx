'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useRef, useState } from 'react';
import PayNowButton from '@/app/components/dashboard/PayNowButton';
import {
  PaymentSpinner,
  PaymentStepIndicator,
  type PaymentStepStates,
} from '@/app/components/dashboard/PaymentLoadingOverlay';
import PaymentResultDetails, {
  isValidBookingId,
  type PaymentResultBookingSummary,
} from '@/app/components/payment/PaymentResultDetails';
import { getPaymentStatus, verifyPaymentStatus } from '@/app/lib/payment-api';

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
    eyebrow: 'Payment verification',
    title: 'Your Payment is Processing...',
    description:
      'We have not received final confirmation from SSLCommerz yet. Check your payment status below before trying to pay again.',
    headerClass: 'bg-gradient-to-br from-orange-500 to-orange-600',
    iconClass: 'bg-white/15 ring-white/30',
    eyebrowClass: 'text-orange-100',
    descriptionClass: 'text-orange-50',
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

function getFailureSteps(outcome: FailureOutcome, serverStatus: string | null): PaymentStepStates {
  if (serverStatus === 'Paid' || outcome === 'refunded' || serverStatus === 'Refunded') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'done',
    };
  }

  if (outcome === 'pending') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'active',
    };
  }

  if (outcome === 'cancelled') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'warning',
      paymentVerification: 'pending',
    };
  }

  return {
    orderCreated: 'done',
    paymentProcessing: 'error',
    paymentVerification: 'pending',
  };
}

function OutcomeIcon({ outcome, isPaid }: { outcome: FailureOutcome; isPaid: boolean }) {
  if (isPaid) {
    return (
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
    );
  }

  if (outcome === 'pending') {
    return <PaymentSpinner className="h-8 w-8 text-white" />;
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
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 rounded-3xl border border-orange-100 bg-white p-10 text-center shadow-sm">
        <PaymentSpinner className="h-8 w-8 text-orange-600" />
        <p className="text-sm font-medium text-gray-600">Loading payment result...</p>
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialOutcome = normalizeOutcome(searchParams.get('payment') ?? searchParams.get('status'));
  const bookingId = (searchParams.get('bookingId') ?? '').trim();
  const transactionId = (searchParams.get('transactionId') ?? '').trim().slice(0, 120);
  const hasValidBookingId = isValidBookingId(bookingId);

  const [serverPaymentStatus, setServerPaymentStatus] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const verifyingRef = useRef(false);

  const handleBookingLoaded = useCallback((booking: PaymentResultBookingSummary | null) => {
    setServerPaymentStatus(booking?.paymentStatus ?? null);
  }, []);

  const redirectToSuccess = useCallback(() => {
    const params = new URLSearchParams({ payment: 'success' });
    if (bookingId) params.set('bookingId', bookingId);
    if (transactionId) params.set('transactionId', transactionId);
    router.replace(`/payment/success?${params.toString()}`);
  }, [bookingId, router, transactionId]);

  const handleVerifyStatus = useCallback(async () => {
    if (!transactionId || verifyingRef.current) return;

    verifyingRef.current = true;
    setVerifying(true);
    setVerifyError('');

    try {
      const payment = await verifyPaymentStatus(transactionId);
      const status = getPaymentStatus(payment);
      setServerPaymentStatus(status);

      if (status === 'Paid') {
        redirectToSuccess();
      }
    } catch (error) {
      setVerifyError(
        error instanceof Error
          ? error.message
          : 'Could not verify payment status right now. Please try again shortly.',
      );
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }, [redirectToSuccess, transactionId]);

  const isConfirmedPaid = serverPaymentStatus === 'Paid';
  const effectiveOutcome: FailureOutcome =
    serverPaymentStatus === 'Refunded'
      ? 'refunded'
      : serverPaymentStatus === 'Failed' && initialOutcome === 'pending'
        ? 'failed'
        : initialOutcome;

  const copy = isConfirmedPaid
    ? {
        eyebrow: 'Payment successful',
        title: 'Payment confirmed',
        description:
          'Our server confirmed this booking has already been paid. You do not need to pay again.',
        headerClass: 'bg-gradient-to-br from-emerald-600 to-teal-600',
        iconClass: 'bg-white/15 ring-white/30',
        eyebrowClass: 'text-emerald-100',
        descriptionClass: 'text-emerald-50',
      }
    : FAILURE_COPY[effectiveOutcome];

  // Never allow retry if server already confirmed Paid or Refunded.
  const canRetry =
    hasValidBookingId &&
    !isConfirmedPaid &&
    serverPaymentStatus !== 'Refunded' &&
    (effectiveOutcome === 'failed' || effectiveOutcome === 'cancelled');

  const canCheckStatus =
    Boolean(transactionId) && !isConfirmedPaid && effectiveOutcome === 'pending';

  const steps = getFailureSteps(effectiveOutcome, serverPaymentStatus);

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
              <OutcomeIcon outcome={effectiveOutcome} isPaid={isConfirmedPaid} />
            </div>
            <p
              className={`mt-4 text-xs font-semibold uppercase tracking-[0.18em] ${copy.eyebrowClass}`}
            >
              {copy.eyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{copy.title}</h1>
            <p className={`mx-auto mt-2 max-w-lg text-sm leading-6 ${copy.descriptionClass}`}>
              {copy.description}
            </p>
          </div>

          <div className="space-y-5 p-5 sm:p-8">
            <PaymentStepIndicator steps={steps} variant="subtle" />

            {!isConfirmedPaid && effectiveOutcome === 'pending' && (
              <p
                role="status"
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-center text-xs font-semibold text-amber-900"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                >
                  <path d="M12 3 2.8 19h18.4L12 3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 16.5h.01" />
                </svg>
                <span>Do not pay again until verification completes.</span>
              </p>
            )}

            <PaymentResultDetails
              bookingId={bookingId}
              transactionId={transactionId}
              onBookingLoaded={handleBookingLoaded}
            />

            {verifyError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                {verifyError}
              </p>
            )}

            {paymentError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                {paymentError}
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {canCheckStatus && (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleVerifyStatus()}
                  className={`${PRIMARY_BUTTON} gap-2 disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {verifying && <PaymentSpinner className="h-4 w-4" />}
                  <span>{verifying ? 'Verifying...' : 'Check Payment Status'}</span>
                </button>
              )}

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
                  className={canRetry || canCheckStatus ? SECONDARY_BUTTON : PRIMARY_BUTTON}
                >
                  {effectiveOutcome === 'pending' && !isConfirmedPaid
                    ? 'View Booking Status'
                    : 'View Booking Details'}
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
