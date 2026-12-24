import { authorizedFetch } from './authorized-fetch';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PersonSummary {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

export interface PaymentBookingSummary {
  _id?: string;
  eventType?: string;
  eventDate?: string;
  eventLocation?: string;
  guestCount?: number;
  totalAmount?: number;
  bookingStatus?: BookingStatus | string;
  packageSnapshot?: {
    name?: string;
    category?: string;
    pricePerPerson?: number;
  };
}

export interface PaymentRecord {
  _id: string;
  bookingId?: PaymentBookingSummary | string | null;
  customerId?: PersonSummary | string | null;
  managerId?: PersonSummary | string | null;
  transactionId: string;
  amount: number;
  currency?: string;
  status?: PaymentStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  gatewayTransactionId?: string;
  paidAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingPaymentSummary {
  _id: string;
  eventType?: string;
  eventDate?: string;
  guestCount?: number;
  pricePerPerson?: number;
  totalAmount?: number;
  bookingStatus?: BookingStatus | string;
  paymentStatus?: PaymentStatus;
  awaitingPayment?: boolean;
  packageSnapshot?: {
    name?: string;
    pricePerPerson?: number;
  };
  customerId?: PersonSummary | string | null;
  managerId?: PersonSummary | string | null;
}

interface CheckoutResponse {
  payment: PaymentRecord;
  gateway: {
    provider?: string;
    mode?: string;
    gatewayPageURL?: string;
  };
}

export interface PaymentHistoryParams {
  limit?: number;
  page?: number;
  status?: PaymentStatus | '';
  bookingId?: string;
}

export interface PaymentListParams extends PaymentHistoryParams {
  customerId?: string;
  managerId?: string;
}

export type PaymentFeedbackTone = 'success' | 'error' | 'warning' | 'info';

export interface PaymentFeedbackContent {
  tone: PaymentFeedbackTone;
  title: string;
  message: string;
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  }

  const serialized = query.toString();
  return serialized ? `?${serialized}` : '';
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authorizedFetch(path, { ...init, cache: 'no-store' });
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || 'Request failed. Please try again.');
  }

  return result.data;
}

/**
 * Only redirect to HTTPS SSLCommerz hosts. The checkout URL comes from our
 * backend, and this guard prevents open-redirect style responses from being followed.
 */
function getTrustedSslcommerzCheckoutUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Payment gateway did not return a checkout link.');
  }

  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('Payment gateway returned an invalid checkout link.');
  }

  const hostname = url.hostname.toLowerCase();
  const isSslcommerzHost = hostname === 'sslcommerz.com' || hostname.endsWith('.sslcommerz.com');

  if (
    url.protocol !== 'https:' ||
    !isSslcommerzHost ||
    url.username ||
    url.password
  ) {
    throw new Error('Payment gateway returned an unverified checkout link.');
  }

  return url.toString();
}

export function getPaymentStatus(
  payment: Pick<PaymentRecord, 'status' | 'paymentStatus'>,
): PaymentStatus {
  return payment.status ?? payment.paymentStatus ?? 'Pending';
}

export function getPersonSummary(
  value: PersonSummary | string | null | undefined,
): PersonSummary | null {
  return value && typeof value === 'object' ? value : null;
}

export function getPaymentBooking(
  value: PaymentRecord['bookingId'],
): PaymentBookingSummary | null {
  return value && typeof value === 'object' ? value : null;
}

export function getPaymentBookingId(payment: PaymentRecord): string {
  const booking = payment.bookingId;

  if (!booking) return '';
  return typeof booking === 'string' ? booking : (booking._id ?? '');
}

export function isBookingAwaitingPayment(
  booking:
    | {
        awaitingPayment?: boolean;
        bookingStatus?: BookingStatus | string | null;
        paymentStatus?: PaymentStatus | string | null;
      }
    | null
    | undefined,
): boolean {
  if (!booking) return false;

  if (typeof booking.awaitingPayment === 'boolean') {
    return booking.awaitingPayment;
  }

  return (
    (booking.bookingStatus === 'Confirmed' || booking.bookingStatus === 'Completed') &&
    booking.paymentStatus !== 'Paid' &&
    booking.paymentStatus !== 'Refunded'
  );
}

export function formatCurrency(amount: number | null | undefined, currency = 'BDT'): string {
  const value = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  const formatted = value.toLocaleString('en-BD');
  const code = (currency || 'BDT').toUpperCase();

  return code === 'BDT' ? `৳${formatted}` : `${code} ${formatted}`;
}

export function getPaymentFeedback(
  outcome: string | null | undefined,
): PaymentFeedbackContent | null {
  switch ((outcome ?? '').trim().toLowerCase()) {
    case 'success':
      return {
        tone: 'success',
        title: 'Payment successful',
        message:
          'Your payment was verified by SSLCommerz. Your booking is now marked as paid.',
      };
    case 'failed':
      return {
        tone: 'error',
        title: 'Payment failed',
        message:
          'SSLCommerz could not complete this payment. You can try again from your booking.',
      };
    case 'cancelled':
      return {
        tone: 'warning',
        title: 'Payment cancelled',
        message:
          'Checkout was cancelled before payment was completed. You can pay whenever you are ready.',
      };
    case 'pending':
      return {
        tone: 'info',
        title: 'Payment verification pending',
        message:
          'We have not received final confirmation from SSLCommerz yet. Refresh this page or check your payment history shortly.',
      };
    case 'refunded':
      return {
        tone: 'info',
        title: 'Payment refunded',
        message: 'This payment has been marked as refunded. Check your payment history for details.',
      };
    default:
      return null;
  }
}

/**
 * Starts checkout using only the booking ID. The server calculates the trusted
 * amount from the package price and guest count; the client never submits an amount.
 */
export async function startPaymentCheckout(bookingId: string): Promise<string> {
  if (!bookingId) {
    throw new Error('Booking is required to start payment.');
  }

  const result = await requestJson<CheckoutResponse>('/api/payments/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bookingId }),
  });

  return getTrustedSslcommerzCheckoutUrl(result?.gateway?.gatewayPageURL);
}

export async function getPaymentHistory(
  params: PaymentHistoryParams = {},
): Promise<PaymentRecord[]> {
  return requestJson<PaymentRecord[]>(
    `/api/payments/history${buildQuery({
      limit: params.limit ?? 100,
      page: params.page,
      status: params.status,
      bookingId: params.bookingId,
    })}`,
  );
}

export async function getPayments(params: PaymentListParams = {}): Promise<PaymentRecord[]> {
  return requestJson<PaymentRecord[]>(
    `/api/payments${buildQuery({
      limit: params.limit ?? 100,
      page: params.page,
      status: params.status,
      customerId: params.customerId,
      managerId: params.managerId,
    })}`,
  );
}

export async function getAwaitingPaymentBookings(
  limit = 100,
): Promise<BookingPaymentSummary[]> {
  return requestJson<BookingPaymentSummary[]>(
    `/api/bookings/manager${buildQuery({
      awaitingPayment: 'true',
      limit,
    })}`,
  );
}
