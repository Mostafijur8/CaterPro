'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { PaymentErrorCode } from '@/app/lib/payment-api';

export type PaymentOverlayStage = 'preparing' | 'redirecting' | 'verifying' | 'error';
export type PaymentStepState = 'pending' | 'active' | 'done' | 'error' | 'warning';

export interface PaymentStepStates {
  orderCreated: PaymentStepState;
  paymentProcessing: PaymentStepState;
  paymentVerification: PaymentStepState;
}

interface PaymentLoadingOverlayProps {
  open: boolean;
  stage: PaymentOverlayStage;
  isSlow: boolean;
  redirectDelayed: boolean;
  redirectUrl?: string;
  errorMessage?: string;
  errorCode?: PaymentErrorCode;
  failedStep?: 'orderCreated' | 'paymentProcessing' | 'paymentVerification';
  onRetry?: () => void;
  onClose?: () => void;
}

const subscribeNoop = () => () => undefined;
const useIsClient = () =>
  useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

function getErrorHeading(code: PaymentErrorCode = 'api'): string {
  switch (code) {
    case 'timeout':
      return 'Payment Request Timed Out';
    case 'network':
      return 'Connection Interrupted';
    case 'auth':
      return 'Authentication Required';
    case 'gateway':
      return 'Payment Gateway Unavailable';
    case 'conflict':
      return 'Payment Already Processed';
    default:
      return 'Could Not Start Payment';
  }
}

export function PaymentSpinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={`animate-spin motion-reduce:animate-none ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-25"
      />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

const STEP_LABELS = [
  { key: 'orderCreated' as const, number: 1, label: 'Order Created' },
  { key: 'paymentProcessing' as const, number: 2, label: 'Payment Processing' },
  { key: 'paymentVerification' as const, number: 3, label: 'Payment Verification' },
];

export function PaymentStepIndicator({
  steps,
  variant = 'light',
  className = '',
}: {
  steps: PaymentStepStates;
  variant?: 'light' | 'subtle';
  className?: string;
}) {
  const containerClass =
    variant === 'subtle'
      ? 'rounded-2xl border border-orange-100 bg-orange-50/50 p-3.5 sm:p-4'
      : 'rounded-2xl border border-gray-100 bg-gray-50/80 p-3.5 sm:p-4';

  return (
    <ol
      aria-label="Payment progress steps"
      className={`grid grid-cols-3 gap-2 sm:gap-3 ${containerClass} ${className}`}
    >
      {STEP_LABELS.map((step, index) => {
        const state = steps[step.key];
        const isDone = state === 'done';
        const isActive = state === 'active';
        const isError = state === 'error';
        const isWarning = state === 'warning';

        const badgeClass = isDone
          ? 'bg-emerald-600 text-white ring-emerald-100'
          : isActive
            ? 'bg-orange-600 text-white ring-orange-200 ring-4'
            : isError
              ? 'bg-rose-600 text-white ring-rose-100'
              : isWarning
                ? 'bg-amber-500 text-white ring-amber-100'
                : 'bg-white text-gray-400 border border-gray-200';

        const labelClass = isDone
          ? 'text-emerald-800'
          : isActive
            ? 'text-orange-700 font-bold'
            : isError
              ? 'text-rose-700'
              : isWarning
                ? 'text-amber-800'
                : 'text-gray-500';

        return (
          <li key={step.key} className="relative flex flex-col items-center text-center">
            {index < STEP_LABELS.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-[calc(50%+1rem)] right-[calc(-50%+1rem)] top-3.5 hidden h-0.5 sm:block ${
                  isDone ? 'bg-emerald-400' : isActive ? 'bg-orange-200' : 'bg-gray-200'
                }`}
              />
            )}
            <span
              aria-current={isActive ? 'step' : undefined}
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${badgeClass}`}
            >
              {isDone ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="m5 12.5 4.2 4.2L19 7" />
                </svg>
              ) : isError ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
              ) : isWarning ? (
                <span aria-hidden="true">!</span>
              ) : isActive ? (
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
              ) : (
                step.number
              )}
            </span>
            <span
              className={`mt-2 text-[11px] font-semibold leading-tight sm:text-xs ${labelClass}`}
            >
              <span className="sr-only">Step {step.number}: </span>
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function getOverlaySteps(
  stage: PaymentOverlayStage,
  failedStep: 'orderCreated' | 'paymentProcessing' | 'paymentVerification',
): PaymentStepStates {
  if (stage === 'preparing') {
    return {
      orderCreated: 'active',
      paymentProcessing: 'pending',
      paymentVerification: 'pending',
    };
  }

  if (stage === 'redirecting') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'active',
      paymentVerification: 'pending',
    };
  }

  if (stage === 'verifying') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'active',
    };
  }

  if (failedStep === 'paymentVerification') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'done',
      paymentVerification: 'error',
    };
  }

  if (failedStep === 'paymentProcessing') {
    return {
      orderCreated: 'done',
      paymentProcessing: 'error',
      paymentVerification: 'pending',
    };
  }

  return {
    orderCreated: 'error',
    paymentProcessing: 'pending',
    paymentVerification: 'pending',
  };
}

export default function PaymentLoadingOverlay({
  open,
  stage,
  isSlow,
  redirectDelayed,
  redirectUrl,
  errorMessage,
  errorCode = 'api',
  failedStep = 'orderCreated',
  onRetry,
  onClose,
}: PaymentLoadingOverlayProps) {
  const isClient = useIsClient();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && stage === 'error') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, stage, onClose]);

  if (!open || !isClient) return null;

  const isError = stage === 'error';
  const isRedirecting = stage === 'redirecting';
  const isVerifying = stage === 'verifying';
  const steps = getOverlaySteps(stage, failedStep);

  const title = isError ? getErrorHeading(errorCode) : 'Your Payment is Processing...';

  const subtitle = isError
    ? errorMessage || 'Something went wrong while starting your payment. Please try again.'
    : 'Please wait while we securely process your payment.';

  const statusDetail = isVerifying
    ? 'Verifying your transaction securely with SSLCommerz.'
    : isRedirecting
      ? 'Your checkout order is ready. Opening the secure SSLCommerz payment page.'
      : 'Creating your secure payment session with SSLCommerz.';

  const content = (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm"
      role={isError ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-busy={!isError}
      aria-labelledby="payment-overlay-title"
      aria-describedby="payment-overlay-description"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-2xl">
        <div className="h-1.5 w-full overflow-hidden bg-orange-100">
          {isError ? (
            <div className="h-full w-full bg-rose-500" />
          ) : (
            <div className="payment-progress-bar h-full w-1/3 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600" />
          )}
        </div>

        <div className="p-5 text-center sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 ring-1 ring-orange-100">
            {isError ? (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M12 3 2.8 19h18.4L12 3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 16.5h.01" />
                </svg>
              </div>
            ) : (
              <div className="relative flex h-12 w-12 items-center justify-center text-orange-600">
                <span
                  aria-hidden="true"
                  className="h-12 w-12 animate-spin rounded-full border-[3.5px] border-orange-200 border-t-orange-600 motion-reduce:animate-none"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-2 animate-ping rounded-full bg-orange-400/15 motion-reduce:animate-none"
                />
                {isRedirecting ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="relative h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M7 17 17 7" />
                    <path d="M8 7h9v9" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="relative h-5 w-5"
                    aria-hidden="true"
                  >
                    <rect x="4" y="10" width="16" height="10" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                )}
              </div>
            )}
          </div>

          <h2
            id="payment-overlay-title"
            className="mt-4 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl"
          >
            {title}
          </h2>
          <p
            id="payment-overlay-description"
            aria-live="polite"
            className="mt-2 text-sm leading-6 text-gray-600"
          >
            {subtitle}
          </p>

          <PaymentStepIndicator steps={steps} variant="subtle" className="mt-5" />

          {!isError && (
            <>
              <p className="mt-3 text-xs font-medium text-gray-500">{statusDetail}</p>

              <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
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
              </div>

              {isRedirecting && redirectDelayed && redirectUrl && (
                <div className="mt-4 space-y-2">
                  <p role="status" className="text-xs leading-5 text-amber-800">
                    Automatic redirect is taking longer than expected. Click Continue below to
                    proceed securely on SSLCommerz.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                    <a
                      href={redirectUrl}
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
                    >
                      <span>Continue to SSLCommerz</span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                        <path d="m13 5 7 7-7 7" />
                      </svg>
                    </a>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                      Cancel waiting
                    </button>
                  </div>
                </div>
              )}

              {!isRedirecting && isSlow && (
                <p
                  role="status"
                  className="mt-3 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs leading-5 text-orange-900"
                >
                  This is taking a little longer than usual. The payment gateway may be slow right
                  now—we are still waiting for a secure response.
                </p>
              )}

              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-gray-400">
                Secured by SSLCommerz
              </p>
            </>
          )}

          {isError && (
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Close
              </button>
              {errorCode !== 'conflict' && onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
                >
                  Try Again
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
