'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700';
const SECONDARY_BUTTON =
  'inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50';

function PaymentSuccessLoading() {
  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 rounded-3xl border border-orange-100 bg-white p-10 text-center shadow-sm">
        <PaymentSpinner className="h-8 w-8 text-orange-600" />
        <h1 className="text-lg font-bold text-gray-900">Your Payment is Processing...</h1>
        <p className="text-sm text-gray-600">
          Please wait while we securely process your payment.
        </p>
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

function getSuccessSteps(
  checking: boolean,
  serverStatus: string | null,
): PaymentStepStates {
  if (checking) {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'active',
    };
  }

  if (serverStatus === 'Paid' || serverStatus === 'Refunded') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'done',
    };
  }

  if (serverStatus === 'Failed') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'error',
      paymentVerification: 'pending',
    };
  }

  return {
    orderCreated: 'done',
    paymentProcessing: 'done',
    paymentVerification: serverStatus === 'Pending' ? 'active' : 'warning',
  };
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const bookingId = (searchParams.get('bookingId') ?? '').trim();
  const transactionId = (searchParams.get('transactionId') ?? '').trim().slice(0, 120);
  const hasValidBookingId = isValidBookingId(bookingId);

  const [serverPaymentStatus, setServerPaymentStatus] = useState<string | null>(null);
  const [checkingBooking, setCheckingBooking] = useState(hasValidBookingId);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const verifyingRef = useRef(false);

  const handleBookingLoaded = useCallback((booking: PaymentResultBookingSummary | null) => {
    setServerPaymentStatus(booking?.paymentStatus ?? null);
    setCheckingBooking(false);
  }, []);

  const handleVerifyStatus = useCallback(async () => {
    if (!transactionId || verifyingRef.current) return;

    verifyingRef.current = true;
    setVerifying(true);
    setVerifyError('');

    try {
      const payment = await verifyPaymentStatus(transactionId);
      setServerPaymentStatus(getPaymentStatus(payment));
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
  }, [transactionId]);

  const isChecking = checkingBooking || verifying;
  const isConfirmedPaid = serverPaymentStatus === 'Paid';
  const isUnpaidFromServer =
    serverPaymentStatus === 'Pending' ||
    serverPaymentStatus === 'Failed' ||
    serverPaymentStatus === 'Refunded';
  const steps = getSuccessSteps(isChecking, serverPaymentStatus);

  const headerTone = isChecking
    ? {
        border: 'border-orange-200',
        bg: 'bg-gradient-to-br from-orange-500 to-orange-600',
        eyebrow: 'Payment verification',
        title: 'Your Payment is Processing...',
        description: 'Please wait while we securely process your payment.',
      }
    : isUnpaidFromServer
      ? serverPaymentStatus === 'Failed'
        ? {
            border: 'border-rose-200',
            bg: 'bg-gradient-to-br from-rose-600 to-red-600',
            eyebrow: 'Not paid',
            title: 'Payment not confirmed yet',
            description:
              'Our server shows this booking payment was not completed. Please check your payment history or try again securely.',
          }
        : serverPaymentStatus === 'Refunded'
          ? {
              border: 'border-violet-200',
              bg: 'bg-gradient-to-br from-violet-600 to-purple-600',
              eyebrow: 'Payment refunded',
              title: 'This payment was refunded',
              description:
                'Our server shows this payment has been refunded. Check your booking and payment history for details.',
            }
          : {
              border: 'border-sky-200',
              bg: 'bg-gradient-to-br from-sky-600 to-blue-600',
              eyebrow: 'Verification pending',
              title: 'Awaiting final server confirmation',
              description:
                'Our server has not confirmed this payment as paid yet. Use Verify Payment Status below or check your payment history shortly before paying again.',
            }
      : isConfirmedPaid
        ? {
            border: 'border-emerald-200',
            bg: 'bg-gradient-to-br from-emerald-600 to-teal-600',
            eyebrow: 'Payment successful',
            title: 'Payment confirmed',
            description:
              'SSLCommerz verified your payment and your booking has been marked as paid. Thank you for choosing CaterPro.',
          }
        : {
            border: 'border-orange-200',
            bg: 'bg-gradient-to-br from-orange-500 to-amber-600',
            eyebrow: 'Status check needed',
            title: 'Could not confirm status right now',
            description:
              'We could not load your latest booking status to verify this payment. Check your booking details or payment history for server-confirmed status.',
          };

  const canVerify = Boolean(transactionId) && !isConfirmedPaid && serverPaymentStatus !== 'Refunded';
  const canRetry = hasValidBookingId && serverPaymentStatus === 'Failed';

  return (
    <main className="min-h-[70vh] bg-[#fffbf7] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <section
          className={`overflow-hidden rounded-3xl border bg-white shadow-sm ${headerTone.border}`}
        >
          <div className={`${headerTone.bg} px-6 py-8 text-center text-white sm:px-10 sm:py-10`}>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
              {isChecking ? (
                <PaymentSpinner className="h-8 w-8 text-white" />
              ) : serverPaymentStatus === 'Pending' ? (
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
              ) : serverPaymentStatus === 'Failed' ? (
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
              ) : serverPaymentStatus === 'Refunded' ? (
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
              ) : isConfirmedPaid ? (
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
              ) : (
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
                  <path d="M12 11v5" />
                  <path d="M12 8h.01" />
                </svg>
              )}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-white/85">
              {headerTone.eyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{headerTone.title}</h1>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-white/90">
              {headerTone.description}
            </p>
          </div>

          <div className="space-y-5 p-5 sm:p-8">
            <PaymentStepIndicator steps={steps} variant="subtle" />

            {isChecking && (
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
                <span>Do not refresh, close this page, or press Back.</span>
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
              {canVerify && !isChecking && (
                <button
                  type="button"
                  onClick={() => void handleVerifyStatus()}
                  className={PRIMARY_BUTTON}
                >
                  Verify Payment Status
                </button>
              )}

              {canRetry && !isChecking && (
                <PayNowButton
                  bookingId={bookingId}
                  label="Try Payment Again"
                  onError={setPaymentError}
                  className="w-full sm:w-auto"
                />
              )}

              <Link
                href={
                  hasValidBookingId
                    ? `/dashboard/customer/bookings/${bookingId}`
                    : '/dashboard/customer/bookings'
                }
                className={canVerify || canRetry ? SECONDARY_BUTTON : PRIMARY_BUTTON}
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
