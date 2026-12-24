import { AppError } from '../utils/http.js';

export interface PaymentGatewayConfig {
  storeId: string;
  storePassword: string;
  isLive: boolean;
  mode: 'sandbox' | 'live';
  serverUrl: string;
  clientUrl: string;
  initiateUrl: string;
  validateUrl: string;
  queryUrl: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

function stripTrailingSlash(value: string) {
  return value.replace(/\/+$/, '');
}

function isTruthyFlag(value: string | undefined) {
  return ['true', '1', 'yes', 'on'].includes((value ?? '').trim().toLowerCase());
}

function getClientUrl() {
  return stripTrailingSlash(
    process.env.CLIENT_URL?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      'http://localhost:3000',
  );
}

function getServerUrl() {
  return stripTrailingSlash(
    process.env.SERVER_URL?.trim() ||
      process.env.API_URL?.trim() ||
      `http://localhost:${process.env.PORT?.trim() || '5000'}`,
  );
}

export function getPaymentGatewayConfig(): PaymentGatewayConfig {
  const storeId = (process.env.SSLCOMMERZ_STORE_ID ?? process.env.SSLCZ_STORE_ID ?? '').trim();
  const storePassword = (
    process.env.SSLCOMMERZ_STORE_PASSWORD ??
    process.env.SSLCOMMERZ_STORE_PASSWD ??
    process.env.SSLCZ_STORE_PASSWD ??
    ''
  ).trim();

  if (!storeId || !storePassword) {
    throw new AppError(
      503,
      'SSLCommerz payment gateway is not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD.',
    );
  }

  const hasExplicitLiveFlag =
    process.env.SSLCOMMERZ_IS_LIVE !== undefined && process.env.SSLCOMMERZ_IS_LIVE.trim() !== '';
  const isLive = hasExplicitLiveFlag
    ? isTruthyFlag(process.env.SSLCOMMERZ_IS_LIVE)
    : (process.env.PAYMENT_GATEWAY_MODE ?? '').trim().toLowerCase() === 'live';
  const mode = isLive ? 'live' : 'sandbox';
  const origin = isLive ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';

  const serverUrl = getServerUrl();
  const clientUrl = getClientUrl();

  return {
    storeId,
    storePassword,
    isLive,
    mode,
    serverUrl,
    clientUrl,
    initiateUrl: `${origin}/gwprocess/v4/api.php`,
    validateUrl: `${origin}/validator/api/validationserverAPI.php`,
    queryUrl: `${origin}/validator/api/merchantTransIDvalidationAPI.php`,
    successUrl: `${serverUrl}/api/payments/sslcommerz/success`,
    failUrl: `${serverUrl}/api/payments/sslcommerz/fail`,
    cancelUrl: `${serverUrl}/api/payments/sslcommerz/cancel`,
    ipnUrl: `${serverUrl}/api/payments/sslcommerz/ipn`,
  };
}

type PaymentOutcome = 'success' | 'failed' | 'cancelled' | 'pending' | 'refunded';

/**
 * Browser-facing result URL after SSLCommerz redirects the customer back.
 * The payment result itself is always determined server-side before redirecting.
 */
function getClientPaymentResultUrl(
  outcome: PaymentOutcome,
  options: { bookingId?: string; transactionId?: string } = {},
) {
  const params = new URLSearchParams({ payment: outcome });

  if (options.bookingId) params.set('bookingId', options.bookingId);
  if (options.transactionId) params.set('transactionId', options.transactionId);

  const resultPath = outcome === 'success' ? '/payment/success' : '/payment/fail';
  return `${getClientUrl()}${resultPath}?${params.toString()}`;
}

export function getClientPaymentRedirectUrl(
  bookingId: string,
  outcome: PaymentOutcome,
  transactionId?: string,
) {
  return getClientPaymentResultUrl(outcome, { bookingId, transactionId });
}

/**
 * Fallback redirect when a gateway callback does not include a booking or
 * transaction ID we can map back to a booking.
 */
export function getClientPaymentsRedirectUrl(
  outcome: PaymentOutcome,
  transactionId?: string,
) {
  return getClientPaymentResultUrl(outcome, { transactionId });
}
