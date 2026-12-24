'use client';

import { useEffect, useState, type ReactNode } from 'react';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { formatCurrency } from '@/app/lib/payment-api';

interface BookingSummary {
  _id: string;
  eventType?: string;
  totalAmount?: number;
  bookingStatus?: string;
  paymentStatus?: string;
  packageSnapshot?: {
    name?: string;
  };
}

export function isValidBookingId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}

export default function PaymentResultDetails({
  bookingId,
  transactionId,
}: {
  bookingId: string;
  transactionId: string;
}) {
  const hasValidBookingId = isValidBookingId(bookingId);
  const [booking, setBooking] = useState<BookingSummary | null>(null);
  const [loading, setLoading] = useState(hasValidBookingId);

  useEffect(() => {
    if (!hasValidBookingId) return;

    let active = true;

    const load = async () => {
      setLoading(true);

      try {
        const response = await authorizedFetch(`/api/bookings/${bookingId}`, { cache: 'no-store' });
        const result = (await response.json().catch(() => null)) as {
          success?: boolean;
          data?: BookingSummary;
        } | null;

        if (active && response.ok && result?.success && result.data) {
          setBooking(result.data);
        }
      } catch {
        // Booking details are optional; the result page still renders without them.
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [bookingId, hasValidBookingId]);

  const rows: Array<{ label: string; value: ReactNode }> = [];
  const visibleBooking = hasValidBookingId ? booking : null;

  if (loading) {
    rows.push({
      label: 'Booking',
      value: <span className="text-xs font-medium text-gray-400">Loading booking details...</span>,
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
