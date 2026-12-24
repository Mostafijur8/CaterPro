'use client';

import { useEffect, useState } from 'react';
import { startPaymentCheckout } from '@/app/lib/payment-api';

interface PayNowButtonProps {
  bookingId: string;
  onError?: (message: string) => void;
  className?: string;
  label?: string;
}

const BASE_CLASS =
  'inline-flex items-center justify-center rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4';

export default function PayNowButton({
  bookingId,
  onError,
  className = '',
  label = 'Pay Now',
}: PayNowButtonProps) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const resetLoading = () => setLoading(false);
    window.addEventListener('pageshow', resetLoading);

    return () => window.removeEventListener('pageshow', resetLoading);
  }, []);

  const handlePay = async () => {
    if (loading) return;

    setLoading(true);

    try {
      const gatewayPageURL = await startPaymentCheckout(bookingId);
      window.location.assign(gatewayPageURL);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not start payment. Please try again.';
      onError?.(message);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handlePay()}
      disabled={loading}
      className={`${BASE_CLASS} ${className}`}
    >
      {loading ? 'Redirecting...' : label}
    </button>
  );
}
