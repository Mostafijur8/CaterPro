'use client';

import { useRef, useState } from 'react';
import { useToast } from '@/app/components/ToastProvider';
import { authorizedFetch } from '@/app/lib/authorized-fetch';
import { PaymentSpinner } from './PaymentLoadingOverlay';

const APPROVED_QUOTATION_STATUSES = new Set([
  'Confirmed',
  'Preparation',
  'In Progress',
  'Completed',
]);

export function isQuotationDownloadable(bookingStatus?: string | null): boolean {
  return Boolean(bookingStatus && APPROVED_QUOTATION_STATUSES.has(bookingStatus));
}

interface DownloadQuotationButtonProps {
  bookingId: string;
  label?: string;
  className?: string;
  variant?: 'default' | 'compact';
  onError?: (message: string) => void;
}

export default function DownloadQuotationButton({
  bookingId,
  label = 'Download PDF Quotation',
  className = '',
  variant = 'default',
  onError,
}: DownloadQuotationButtonProps) {
  const { toast } = useToast();
  const [downloading, setDownloading] = useState(false);
  const busyRef = useRef(false);

  const handleDownload = async () => {
    if (busyRef.current || !bookingId) return;

    busyRef.current = true;
    setDownloading(true);

    try {
      const response = await authorizedFetch(`/api/bookings/${bookingId}/quotation`, {
        method: 'GET',
        cache: 'no-store',
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(result?.message || 'Could not download quotation PDF.');
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/pdf')) {
        throw new Error('Server returned an unexpected file format.');
      }

      const blob = await response.blob();
      const shortId = bookingId.slice(-8).toLowerCase();
      const fileName = `caterpro-quotation-${shortId}.pdf`;
      const objectUrl = window.URL.createObjectURL(blob);

      try {
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = fileName;
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } finally {
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
      }

      toast('Quotation PDF downloaded.', 'success');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not download quotation PDF.';
      onError?.(message);
      toast(message, 'error');
    } finally {
      busyRef.current = false;
      setDownloading(false);
    }
  };

  const baseClass =
    variant === 'compact'
      ? 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60'
      : 'inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={downloading}
      aria-busy={downloading}
      className={`${baseClass} ${className}`}
    >
      {downloading ? (
        <PaymentSpinner className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
      )}
      <span>{downloading ? 'Generating PDF...' : label}</span>
    </button>
  );
}
