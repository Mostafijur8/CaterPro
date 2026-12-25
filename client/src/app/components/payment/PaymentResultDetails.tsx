'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { PaymentSpinner } from '@/app/components/dashboard/PaymentLoadingOverlay';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { formatCurrency } from '@/app/lib/payment-api';

export interface PaymentResultBookingSummary {
  _id: string;
  eventType?: string;
  totalAmount?: number;
  bookingStatus?: string;
  paymentStatus?: string;
  packageSnapshot?: {
    name?: string;
  };
}

const DETAILS_TIMEOUT_MS = 15_000;

export function isValidBookingId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}

export default function PaymentResultDetails({
  bookingId,
  transactionId,
  onBookingLoaded,
}: {
  bookingId: string;
  transactionId: string;
  onBookingLoaded?: (booking: PaymentResultBookingSummary | null) => void;
}) {
  const hasValidBookingId = isValidBookingId(bookingId);
  const [booking, setBooking] = useState<PaymentResultBookingSummary | null>(null);
  const [loading, setLoading] = useState(hasValidBookingId);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!hasValidBookingId) {
      onBookingLoaded?.(null);
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), DETAILS_TIMEOUT_MS);

    const load = async () => {
      setLoading(true);
      setLoadFailed(false);

      try {
        const response = await authorizedFetch(`/api/bookings/${bookingId}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const result = (await response.json().catch(() => null)) as {
          success?: boolean;
          data?: PaymentResultBookingSummary;
        } | null;

        if (!active) return;

        if (response.ok && result?.success && result.data) {
          setBooking(result.data);
          onBookingLoaded?.(result.data);
        } else {
          setLoadFailed(true);
          onBookingLoaded?.(null);
        }
      } catch {
        if (!active) return;
        setLoadFailed(true);
        onBookingLoaded?.(null);
      } finally {
        window.clearTimeout(timer);
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [bookingId, hasValidBookingId, onBookingLoaded, retryCount]);

  const rows: Array<{ label: string; value: ReactNode }> = [];
  const visibleBooking = hasValidBookingId ? booking : null;

  if (loading) {
    rows.push({
      label: 'Booking',
      value: (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-orange-700">
          <PaymentSpinner className="h-3.5 w-3.5" />
          Confirming booking details...
        </span>
      ),
    });
  } else if (visibleBooking) {
    const packageName = visibleBooking.packageSnapshot?.name || visibleBooking.eventType;

    if (packageName) {
      rows.push({ label: 'Package', value: packageName });
    }

    if (typeof visibleBooking.totalAmount === 'number') {
      rows.push({
        label: 'Amount',
        value: formatCurrency(visibleBooking.totalAmount),
      });
    }

    if (visibleBooking.bookingStatus) {
      rows.push({
        label: 'Booking status',
        value: <StatusBadge status={visibleBooking.bookingStatus} />,
      });
    }

    if (visibleBooking.paymentStatus) {
      rows.push({
        label: 'Payment status',
        value: <StatusBadge status={visibleBooking.paymentStatus} />,
      });
    }
  } else if (hasValidBookingId && loadFailed) {
    rows.push({
      label: 'Booking',
      value: (
        <span className="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-amber-700 sm:justify-end">
          <span>Could not refresh booking details.</span>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="font-semibold text-orange-600 underline underline-offset-2 hover:text-orange-700"
          >
            Retry
          </button>
        </span>
      ),
    });
  }

  rows.push({
    label: 'Transaction ID',
    value: (
      <span className="break-all font-mono text-xs font-semibold text-gray-800">
        {transactionId || 'Not available'}
      </span>
    ),
  });

  if (hasValidBookingId) {
    rows.push({
      label: 'Booking ID',
      value: (
        <span className="font-mono text-xs font-semibold text-gray-800">
          #{bookingId.slice(-8)}
        </span>
      ),
    });
  }

  return (
    <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-gray-50/70 px-4 sm:px-5">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <dt className="shrink-0 text-gray-500">{row.label}</dt>
          <dd className="min-w-0 break-words font-semibold text-gray-900 sm:text-right">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
