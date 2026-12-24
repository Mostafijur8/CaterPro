import { getPaymentGatewayConfig } from '../config/payment.js';

const REQUEST_TIMEOUT_MS = 20_000;
const SENSITIVE_KEY_PATTERN = /(passw|secret|session_?key|store_?id|card_?no)/i;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return null;
}

function truncate(value: string, maxLength: number) {
  return value.trim().slice(0, maxLength);
}

/**
 * Removes credentials and card/session secrets before gateway responses are
 * persisted or returned by the API.
 */
export function sanitizeGatewayResponse<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeGatewayResponse(item)) as unknown as T;
  }

  if (value && typeof value === 'object') {
    const sanitized: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) continue;
      sanitized[key] = sanitizeGatewayResponse(item);
    }

    return sanitized as T;
  }

  return value;
}

async function readJsonResponse(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();

  if (!text) return {};

  try {
    const parsed: unknown = JSON.parse(text);
    return asRecord(parsed) ?? {};
  } catch {
    return { rawText: text.slice(0, 1000) };
  }
}

export interface SslcommerzInitiateInput {
  transactionId: string;
  amount: number;
  currency: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  customerAddress?: string;
  productName: string;
  productCategory?: string;
  guestCount: number;
}

export interface SslcommerzInitiationResult {
  success: boolean;
  gatewayPageURL?: string;
  raw: Record<string, unknown>;
  message?: string;
}

export async function initiateSslcommerzPayment(
  input: SslcommerzInitiateInput,
): Promise<SslcommerzInitiationResult> {
  const config = getPaymentGatewayConfig();

  const customerName = truncate(input.customerName || 'CaterPro Customer', 100);
  const customerAddress = truncate(input.customerAddress || 'Dhaka', 100);

  const form = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: input.amount.toFixed(2),
    currency: input.currency,
    tran_id: input.transactionId,
    success_url: config.successUrl,
    fail_url: config.failUrl,
    cancel_url: config.cancelUrl,
    ipn_url: config.ipnUrl,
    cus_name: customerName,
    cus_email: truncate(input.customerEmail || 'customer@caterpro.local', 100),
    cus_phone: truncate(input.customerPhone || '01700000000', 20),
    cus_add1: customerAddress,
    cus_city: 'Dhaka',
    cus_state: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    ship_name: customerName,
    ship_add1: customerAddress,
    ship_city: 'Dhaka',
    ship_state: 'Dhaka',
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
    product_name: truncate(input.productName || 'Catering Package', 250),
    product_category: truncate(input.productCategory || 'Catering', 100),
    product_profile: 'general',
    shipping_method: 'NO',
    num_of_item: String(input.guestCount),
    value_a: input.bookingId,
    value_b: input.transactionId,
    value_c: input.customerId,
  });

  try {
    const response = await fetch(config.initiateUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await readJsonResponse(response);
    const sanitized = sanitizeGatewayResponse(raw);

    if (!response.ok) {
      return {
        success: false,
        raw: sanitized,
        message: `SSLCommerz returned HTTP ${response.status}`,
      };
    }

    const status = String(raw.status ?? '').toUpperCase();
    const gatewayPageURL = typeof raw.GatewayPageURL === 'string' ? raw.GatewayPageURL.trim() : '';

    if (status !== 'SUCCESS' || !gatewayPageURL) {
      const failedReason = typeof raw.failedreason === 'string' ? raw.failedreason.trim() : '';

      return {
        success: false,
        raw: sanitized,
        message: failedReason || 'SSLCommerz rejected the payment session',
      };
    }

    return { success: true, gatewayPageURL, raw: sanitized };
  } catch (error) {
    return {
      success: false,
      raw: {},
      message:
        error instanceof Error
          ? `SSLCommerz request failed: ${error.message}`
          : 'SSLCommerz request failed',
    };
  }
}

export interface SslcommerzValidationResult {
  reachable: boolean;
  valid: boolean;
  raw: Record<string, unknown> | null;
  message?: string;
}

/**
 * Server-to-server order validation. A callback/IPN by itself is never treated
 * as proof of payment.
 */
export async function validateSslcommerzTransaction(
  valId: string,
): Promise<SslcommerzValidationResult> {
  const config = getPaymentGatewayConfig();
  const url = new URL(config.validateUrl);
  url.searchParams.set('val_id', valId);
  url.searchParams.set('store_id', config.storeId);
  url.searchParams.set('store_passwd', config.storePassword);
  url.searchParams.set('format', 'json');
  url.searchParams.set('v', '1');

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await readJsonResponse(response);
    const sanitized = sanitizeGatewayResponse(raw);

    if (!response.ok) {
      return {
        reachable: false,
        valid: false,
        raw: sanitized,
        message: `SSLCommerz validation returned HTTP ${response.status}`,
      };
    }

    const status = String(raw.status ?? '').toUpperCase();
    const valid = ['VALID', 'VALIDATED'].includes(status);
    const errorMessage =
      typeof raw.error === 'string'
        ? raw.error
        : typeof raw.failedreason === 'string'
          ? raw.failedreason
          : 'Transaction was not validated by SSLCommerz';

    return {
      reachable: true,
      valid,
      raw: sanitized,
      message: valid ? undefined : errorMessage,
    };
  } catch (error) {
    return {
      reachable: false,
      valid: false,
      raw: null,
      message:
        error instanceof Error
          ? `SSLCommerz validation failed: ${error.message}`
          : 'SSLCommerz validation failed',
    };
  }
}

export interface SslcommerzQueryResult {
  reachable: boolean;
  elements: Array<Record<string, unknown>>;
  raw: Record<string, unknown> | null;
  message?: string;
}

/**
 * Transaction lookup by our tran_id, used as a fallback when no val_id is
 * available. Authoritative confirmation still runs through order validation.
 */
export async function querySslcommerzTransaction(
  transactionId: string,
): Promise<SslcommerzQueryResult> {
  const config = getPaymentGatewayConfig();
  const url = new URL(config.queryUrl);
  url.searchParams.set('tran_id', transactionId);
  url.searchParams.set('store_id', config.storeId);
  url.searchParams.set('store_passwd', config.storePassword);
  url.searchParams.set('format', 'json');
  url.searchParams.set('v', '1');

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await readJsonResponse(response);
    const sanitized = sanitizeGatewayResponse(raw);

    if (!response.ok) {
      return {
        reachable: false,
        elements: [],
        raw: sanitized,
        message: `SSLCommerz transaction query returned HTTP ${response.status}`,
      };
    }

    const rawElement = raw.element;
    const rawElements = Array.isArray(rawElement)
      ? rawElement
      : rawElement && typeof rawElement === 'object'
        ? [rawElement]
        : raw.tran_id
          ? [raw]
          : [];

    const elements = rawElements
      .map((item) => asRecord(item))
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .map((item) => sanitizeGatewayResponse(item));

    return { reachable: true, elements, raw: sanitized };
  } catch (error) {
    return {
      reachable: false,
      elements: [],
      raw: null,
      message:
        error instanceof Error
          ? `SSLCommerz transaction query failed: ${error.message}`
          : 'SSLCommerz transaction query failed',
    };
  }
}
