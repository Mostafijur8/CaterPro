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

const TONE_ICONS = {
  success: '✓',
  error: '!',
  warning: '!',
  info: 'i',
} as const;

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
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/70 text-xs font-bold"
        >
          {TONE_ICONS[feedback.tone]}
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
