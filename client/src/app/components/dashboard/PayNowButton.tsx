'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getPaymentErrorCode,
  startPaymentCheckout,
  type PaymentErrorCode,
} from '@/app/lib/payment-api';
import PaymentLoadingOverlay, {
  PaymentSpinner,
  type PaymentOverlayStage,
} from './PaymentLoadingOverlay';

interface PayNowButtonProps {
  bookingId: string;
  onError?: (message: string) => void;
  className?: string;
  label?: string;
}

const BASE_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4';

const SLOW_RESPONSE_MS = 6_000;
const REDIRECT_DELAY_MS = 5_000;

export default function PayNowButton({
  bookingId,
  onError,
  className = '',
  label = 'Pay Now',
}: PayNowButtonProps) {
  const [stage, setStage] = useState<'idle' | PaymentOverlayStage>('idle');
  const [isSlow, setIsSlow] = useState(false);
  const [redirectDelayed, setRedirectDelayed] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCode, setErrorCode] = useState<PaymentErrorCode>('api');
  const [failedStep, setFailedStep] = useState<
    'orderCreated' | 'paymentProcessing' | 'paymentVerification'
  >('orderCreated');

  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const slowTimerRef = useRef<number | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }

    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  }, []);

  const resetState = useCallback(() => {
    clearTimers();
    inFlightRef.current = false;

    if (!mountedRef.current) return;

    setStage('idle');
    setIsSlow(false);
    setRedirectDelayed(false);
    setRedirectUrl('');
    setErrorMessage('');
    setErrorCode('api');
    setFailedStep('orderCreated');
  }, [clearTimers]);

  useEffect(() => {
    mountedRef.current = true;
    const handlePageShow = () => resetState();
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      mountedRef.current = false;
      clearTimers();
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [clearTimers, resetState]);

  const handlePay = useCallback(async () => {
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    clearTimers();
    setStage('preparing');
    setIsSlow(false);
    setRedirectDelayed(false);
    setRedirectUrl('');
    setErrorMessage('');
    setErrorCode('api');
    setFailedStep('orderCreated');

    slowTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) setIsSlow(true);
    }, SLOW_RESPONSE_MS);

    try {
      const gatewayPageURL = await startPaymentCheckout(bookingId);

      if (!mountedRef.current) return;

      clearTimers();
      setIsSlow(false);
      setRedirectUrl(gatewayPageURL);
      setStage('redirecting');

      redirectTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setRedirectDelayed(true);
      }, REDIRECT_DELAY_MS);

      window.location.assign(gatewayPageURL);
    } catch (error) {
      clearTimers();
      inFlightRef.current = false;

      const message =
        error instanceof Error ? error.message : 'Could not start payment. Please try again.';
      const code = getPaymentErrorCode(error);

      onError?.(message);

      if (!mountedRef.current) return;

      setIsSlow(false);
      setRedirectDelayed(false);
      setErrorMessage(message);
      setErrorCode(code);
      setFailedStep(code === 'gateway' ? 'paymentProcessing' : 'orderCreated');
      setStage('error');
    }
  }, [bookingId, clearTimers, onError]);

  const isBusy = stage === 'preparing' || stage === 'redirecting';

  return (
    <>
      <button
        type="button"
        onClick={() => void handlePay()}
        disabled={isBusy}
        aria-busy={isBusy}
        className={`${BASE_CLASS} ${className}`}
      >
        {isBusy && <PaymentSpinner className="h-3.5 w-3.5 shrink-0" />}
        <span>
          {stage === 'preparing'
            ? 'Preparing...'
            : stage === 'redirecting'
              ? 'Redirecting...'
              : label}
        </span>
      </button>

      <PaymentLoadingOverlay
        open={stage !== 'idle'}
        stage={stage === 'idle' ? 'preparing' : stage}
        isSlow={isSlow}
        redirectDelayed={redirectDelayed}
        redirectUrl={redirectUrl}
        errorMessage={errorMessage}
        errorCode={errorCode}
        failedStep={failedStep}
        onRetry={() => void handlePay()}
        onClose={resetState}
      />
    </>
  );
}
