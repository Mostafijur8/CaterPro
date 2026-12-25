'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getPaymentFeedback } from '@/app/lib/payment-api';

const TONE_STYLES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-200 bg-red-50 text-red-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  info: 'border-blue-200 bg-blue-50 text-blue-900',
} as const;

const TONE_ICON_STYLES = {
  success: 'bg-emerald-100 text-emerald-700',
  error: 'bg-red-100 text-red-700',
  warning: 'bg-amber-100 text-amber-700',
  info: 'bg-blue-100 text-blue-700',
} as const;

function ToneIcon({ tone }: { tone: keyof typeof TONE_STYLES }) {
  if (tone === 'success') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <path d="m5 12.5 4.2 4.2L19 7" />
      </svg>
    );
  }

  if (tone === 'error') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <path d="M12 3 2.8 19h18.4L12 3Z" />
        <path d="M12 9v4" />
        <path d="M12 16.5h.01" />
      </svg>
    );
  }

  if (tone === 'warning') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <path d="M12 7v6" />
        <path d="M12 16.5h.01" />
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
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function PaymentFeedbackContent({ fallbackTransactionId }: { fallbackTransactionId?: string }) {
  const searchParams = useSearchParams();
  const feedback = getPaymentFeedback(searchParams.get('payment'));

  if (!feedback) return null;

  const transactionId = (
    searchParams.get('transactionId')?.trim() ||
    fallbackTransactionId?.trim() ||
    ''
  ).slice(0, 120);

  return (
    <div
      role={feedback.tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border p-3.5 text-sm shadow-sm sm:p-4 ${TONE_STYLES[feedback.tone]}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${TONE_ICON_STYLES[feedback.tone]}`}
        >
          <ToneIcon tone={feedback.tone} />
        </span>
        <div className="min-w-0">
          <p className="font-bold">{feedback.title}</p>
          <p className="mt-1 text-[13px] leading-5 opacity-90">{feedback.message}</p>
          {transactionId && (
            <p className="mt-2 break-all text-xs font-medium opacity-80">
              Transaction ID: <span className="font-mono">{transactionId}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentFeedback({
  fallbackTransactionId,
}: {
  fallbackTransactionId?: string;
}) {
  return (
    <Suspense fallback={null}>
      <PaymentFeedbackContent fallbackTransactionId={fallbackTransactionId} />
    </Suspense>
  );
}
