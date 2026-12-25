import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  getClientPaymentRedirectUrl,
  getClientPaymentsRedirectUrl,
  getPaymentGatewayConfig,
} from '../config/payment.js';
import Booking, { isPayableBookingStatus } from '../models/booking.model.js';
import Package from '../models/package.model.js';
import Payment, {
  PAYMENT_STATUSES,
  generateTransactionId,
  type PaymentStatus,
} from '../models/payment.model.js';
import User from '../models/user.model.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  getParam,
  getQueryString,
  isValidObjectId,
  parsePagination,
  sendSuccess,
  validate,
} from '../utils/http.js';
import {
  initiateSslcommerzPayment,
  querySslcommerzTransaction,
  validateSslcommerzTransaction,
} from '../utils/paymentGateway.js';
import { calculateBookingTotal } from '../utils/pricing.js';
import { notifyPaymentCompleted } from '../services/email.service.js';
import { normalizeRole } from '../utils/roles.js';
import { createPaymentSchema, verifyPaymentSchema } from '../validators/payment.validator.js';

const PAYMENT_POPULATE = [
  {
    path: 'bookingId',
    select:
      'eventType eventDate eventLocation guestCount totalAmount bookingStatus packageSnapshot',
  },
  { path: 'customerId', select: 'name email phone' },
  { path: 'managerId', select: 'name email phone' },
];

const MAX_TRANSACTION_ID_ATTEMPTS = 3;
// SSLCommerz hosted checkout sessions expire quickly. A pending payment whose
// stored checkout URL is older than this is treated as expired and replaced so
// customers are never trapped redirecting to an "Invalid or expired session".
const PENDING_CHECKOUT_REUSE_WINDOW_MS = 15 * 60 * 1000;
const GATEWAY_VALID_STATUSES = new Set(['VALID', 'VALIDATED']);
const GATEWAY_FAILURE_STATUSES = new Set([
  'FAILED',
  'CANCELLED',
  'CANCELED',
  'EXPIRED',
  'UNATTEMPTED',
  'DECLINED',
  'INVALID',
]);

type PaymentDocument = InstanceType<typeof Payment>;
type CallbackOutcome = 'success' | 'failed' | 'cancelled' | 'pending' | 'refunded';
type InitiateInput = Parameters<typeof initiateSslcommerzPayment>[0];
type InitiationResult = Awaited<ReturnType<typeof initiateSslcommerzPayment>>;

// Coalesces concurrent checkout initiations for the same pending payment so a
// double-click cannot create two SSLCommerz sessions for one transaction ID.
const inFlightInitiations = new Map<string, Promise<InitiationResult>>();

function initiatePaymentOnce(paymentId: string, input: InitiateInput): Promise<InitiationResult> {
  const existing = inFlightInitiations.get(paymentId);
  if (existing) return existing;

  const request = initiateSslcommerzPayment(input).finally(() => {
    inFlightInitiations.delete(paymentId);
  });
  inFlightInitiations.set(paymentId, request);
  return request;
}

function refId(value: unknown): string {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return null;
}

function getStringField(value: unknown, key: string): string {
  const record = asRecord(value);
  if (!record) return '';

  const item = record[key];

  if (typeof item === 'string') return item.trim();
  if (typeof item === 'number' || typeof item === 'boolean') return String(item);

  if (Array.isArray(item) && (typeof item[0] === 'string' || typeof item[0] === 'number')) {
    return String(item[0]).trim();
  }

  return '';
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000,
  );
}

/**
 * Existing CaterPro clients read `paymentStatus`. The stored source of truth is
 * `status`; lean queries (lists/history) do not include Mongoose virtuals, so
 * both fields are always returned here.
 */
function serializePayment<T extends Record<string, unknown>>(payment: T) {
  const status = (payment.status ?? payment.paymentStatus ?? 'Pending') as PaymentStatus;
  const serialized = { ...payment };

  // Raw gateway payloads stay in the database; API consumers only need the
  // normalized transaction fields.
  delete serialized.gatewayResponse;

  return {
    ...serialized,
    status,
    paymentStatus: status,
  };
}

function toPaymentObject(payment: PaymentDocument) {
  return serializePayment(
    payment.toObject({ virtuals: true }) as unknown as Record<string, unknown>,
  );
}

function getStoredGatewayPageUrl(payment: PaymentDocument): string {
  return getStringField(payment.gatewayResponse, 'GatewayPageURL');
}

function getStoredCallbackOrigin(payment: PaymentDocument): string {
  return getStringField(payment.gatewayResponse, 'callbackOrigin').replace(/\/+$/, '');
}

function isPendingCheckoutFresh(payment: PaymentDocument): boolean {
  const reference = payment.updatedAt ?? payment.createdAt;
  if (!reference) return false;

  return Date.now() - new Date(reference).getTime() < PENDING_CHECKOUT_REUSE_WINDOW_MS;
}

function gatewayDetailsMatch(payment: PaymentDocument, raw: Record<string, unknown>): boolean {
  if (getStringField(raw, 'tran_id') !== payment.transactionId) return false;

  const amount = toFiniteNumber(raw.amount);
  if (amount === null || Math.abs(amount - payment.amount) > 0.01) return false;

  const currency = getStringField(raw, 'currency').toUpperCase();
  if (!currency || currency !== payment.currency.toUpperCase()) return false;

  // These optional SSLCommerz passthrough values must match when returned.
  const bookingValue = getStringField(raw, 'value_a');
  if (bookingValue && bookingValue !== String(payment.bookingId)) return false;

  const customerValue = getStringField(raw, 'value_c');
  if (customerValue && customerValue !== String(payment.customerId)) return false;

  return true;
}

async function completePayment(payment: PaymentDocument, gatewayResponse: Record<string, unknown>) {
  if (payment.status === 'Paid') return payment;

  // Failed attempts can still be promoted when the gateway later confirms
  // that the customer actually completed payment (e.g. a late callback for a
  // checkout session that was superseded after expiry).
  if (payment.status !== 'Pending' && payment.status !== 'Failed') {
    throw new AppError(409, `Payment cannot be marked as paid from status ${payment.status}`);
  }

  const booking = await Booking.findById(payment.bookingId);

  if (!booking) {
    throw new AppError(404, 'Related booking not found');
  }

  if (!isPayableBookingStatus(booking.bookingStatus)) {
    throw new AppError(400, 'Payment can only be completed for confirmed or completed bookings');
  }

  if (booking.paymentStatus === 'Refunded') {
    throw new AppError(409, 'Refunded bookings cannot be marked as paid');
  }

  if (Math.abs(booking.totalAmount - payment.amount) > 0.01) {
    throw new AppError(409, 'Payment amount does not match the booking total');
  }

  const [duplicatePaid, existingRefunded] = await Promise.all([
    Payment.findOne({
      bookingId: payment.bookingId,
      status: 'Paid',
      _id: { $ne: payment._id },
    }),
    Payment.exists({
      bookingId: payment.bookingId,
      status: 'Refunded',
      _id: { $ne: payment._id },
    }),
  ]);

  if (duplicatePaid) {
    // Another attempt for this booking already succeeded; surface that payment
    // so callbacks still redirect to the successful result.
    return duplicatePaid;
  }

  if (existingRefunded) {
    throw new AppError(409, 'This booking already has a refunded payment');
  }

  const gatewayTransactionId =
    getStringField(gatewayResponse, 'bank_tran_id') ||
    getStringField(gatewayResponse, 'val_id') ||
    undefined;

  const update: Record<string, unknown> = {
    status: 'Paid',
    paidAt: new Date(),
    gatewayResponse,
  };

  if (gatewayTransactionId) update.gatewayTransactionId = gatewayTransactionId;

  let updated: PaymentDocument | null = null;

  try {
    updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $in: ['Pending', 'Failed'] } },
      { $set: update },
      { new: true },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(409, 'This booking already has a successful payment');
    }
    throw error;
  }

  if (!updated) {
    const latest = await Payment.findById(payment._id);
    if (latest?.status === 'Paid') return latest;
    throw new AppError(409, 'Payment is no longer in a payable state');
  }

  await Booking.updateOne({ _id: booking._id }, { $set: { paymentStatus: 'Paid' } });

  void Promise.all([
    User.findById(updated.customerId).select('name email').lean(),
    User.findById(updated.managerId).select('name email').lean(),
  ])
    .then(([customerDoc, managerDoc]) =>
      notifyPaymentCompleted({
        bookingId: String(booking._id),
        packageName: booking.packageSnapshot?.name || booking.eventType || 'Catering Package',
        eventDate: booking.eventDate,
        transactionId: updated.transactionId,
        gatewayTransactionId: updated.gatewayTransactionId,
        amount: updated.amount,
        currency: updated.currency,
        paidAt: updated.paidAt,
        customer: customerDoc,
        manager: managerDoc,
      }),
    )
    .catch((emailError: unknown) => {
      console.error('Could not dispatch payment completed email:', emailError);
    });

  return updated;
}

async function failPayment(
  payment: PaymentDocument,
  details: { gatewayResponse: Record<string, unknown>; gatewayTransactionId?: string },
) {
  if (payment.status === 'Failed' || payment.status === 'Paid' || payment.status === 'Refunded') {
    return payment;
  }

  const update: Record<string, unknown> = {
    status: 'Failed',
    gatewayResponse: details.gatewayResponse,
  };

  if (details.gatewayTransactionId) update.gatewayTransactionId = details.gatewayTransactionId;

  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'Pending' },
    { $set: update },
    { new: true },
  );

  if (!updated) {
    return (await Payment.findById(payment._id)) ?? payment;
  }

  await Booking.updateOne(
    { _id: payment.bookingId, paymentStatus: { $in: ['Pending', 'Failed'] } },
    { $set: { paymentStatus: 'Failed' } },
  );

  return updated;
}

/**
 * Confirms a payment against SSLCommerz server-to-server APIs only.
 * Callback/IPN request fields are never treated as proof of payment.
 */
async function syncPaymentWithGateway(
  paymentId: string | mongoose.Types.ObjectId,
  options: { valId?: string } = {},
) {
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (payment.status === 'Paid') {
    return { payment, verified: true, outcome: 'paid' as const };
  }

  if (payment.status === 'Refunded') {
    return { payment, verified: true, outcome: 'refunded' as const };
  }

  // A failed attempt is re-checked against the gateway so a genuine payment
  // that completed on a previously superseded checkout session can be recovered.
  const wasFailed = payment.status === 'Failed';
  const fallbackOutcome = wasFailed ? ('failed' as const) : ('pending' as const);

  let gatewayUnreachable = true;
  const valId = options.valId?.trim();

  if (valId) {
    const validation = await validateSslcommerzTransaction(valId);

    if (validation.reachable) {
      gatewayUnreachable = false;

      if (validation.valid && validation.raw) {
        if (!gatewayDetailsMatch(payment, validation.raw)) {
          console.warn(
            'SSLCommerz validation payload did not match local payment:',
            payment.transactionId,
          );
          return { payment, verified: true, outcome: fallbackOutcome };
        }

        const paid = await completePayment(payment, validation.raw);
        return { payment: paid, verified: true, outcome: 'paid' as const };
      }
    }
  }

  const query = await querySslcommerzTransaction(payment.transactionId);

  if (query.reachable) {
    gatewayUnreachable = false;

    const matchingElement =
      query.elements.find((item) => getStringField(item, 'tran_id') === payment.transactionId) ??
      (query.elements.length === 1 && !getStringField(query.elements[0], 'tran_id')
        ? query.elements[0]
        : undefined);

    if (matchingElement) {
      const gatewayStatus = getStringField(matchingElement, 'status').toUpperCase();

      if (GATEWAY_VALID_STATUSES.has(gatewayStatus)) {
        const elementValId = getStringField(matchingElement, 'val_id') || valId || '';

        if (elementValId) {
          const validation = await validateSslcommerzTransaction(elementValId);

          if (validation.reachable) {
            gatewayUnreachable = false;

            if (validation.valid && validation.raw) {
              if (!gatewayDetailsMatch(payment, validation.raw)) {
                console.warn(
                  'SSLCommerz validation payload did not match local payment:',
                  payment.transactionId,
                );
                return { payment, verified: true, outcome: fallbackOutcome };
              }

              const paid = await completePayment(payment, validation.raw);
              return { payment: paid, verified: true, outcome: 'paid' as const };
            }
          } else {
            return { payment, verified: wasFailed, outcome: fallbackOutcome };
          }
        }

        return { payment, verified: true, outcome: fallbackOutcome };
      }

      if (GATEWAY_FAILURE_STATUSES.has(gatewayStatus)) {
        const failed = await failPayment(payment, {
          gatewayResponse: matchingElement,
          gatewayTransactionId: getStringField(matchingElement, 'bank_tran_id') || undefined,
        });
        return { payment: failed, verified: true, outcome: 'failed' as const };
      }
    }

    return { payment, verified: true, outcome: fallbackOutcome };
  }

  return {
    payment,
    verified: wasFailed ? true : !gatewayUnreachable,
    outcome: fallbackOutcome,
  };
}

export const createPayment = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const data = validate(createPaymentSchema, req.body);

  const booking = await Booking.findById(data.bookingId);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (String(booking.customerId) !== user.id) {
    throw new AppError(403, 'You can only pay for your own bookings');
  }

  if (!isPayableBookingStatus(booking.bookingStatus)) {
    throw new AppError(400, 'Payment is available only for confirmed or completed bookings');
  }

  if (booking.paymentStatus === 'Paid') {
    throw new AppError(409, 'This booking has already been paid');
  }

  if (booking.paymentStatus === 'Refunded') {
    throw new AppError(409, 'This booking payment has already been refunded');
  }

  const existingSettledPayment = await Payment.findOne({
    bookingId: booking._id,
    status: { $in: ['Paid', 'Refunded'] },
  })
    .select('status')
    .lean();

  if (existingSettledPayment) {
    throw new AppError(
      409,
      existingSettledPayment.status === 'Refunded'
        ? 'This booking payment has already been refunded'
        : 'This booking has already been paid',
    );
  }

  // Fail before mutating the booking or creating a payment record when SSLCommerz is not configured.
  const config = getPaymentGatewayConfig();

  const [cateringPackage, customer] = await Promise.all([
    Package.findById(booking.packageId).select('name category pricePerPerson').lean(),
    User.findById(booking.customerId).select('name email phone address').lean(),
  ]);

  // Authoritative amount: database package price × booking guest count.
  const pricePerPerson = toFiniteNumber(
    cateringPackage?.pricePerPerson ??
      booking.pricePerPerson ??
      booking.packageSnapshot?.pricePerPerson,
  );

  if (pricePerPerson === null) {
    throw new AppError(409, 'Package price is not available for this booking');
  }

  const amount = calculateBookingTotal(pricePerPerson, booking.guestCount);

  if (booking.pricePerPerson !== pricePerPerson || booking.totalAmount !== amount) {
    booking.pricePerPerson = pricePerPerson;
    booking.totalAmount = amount;
    await booking.save();
  }

  let payment: PaymentDocument | null = await Payment.findOne({
    bookingId: booking._id,
    status: 'Pending',
  });
  let reused = Boolean(payment);

  if (payment && Math.abs(payment.amount - amount) > 0.01) {
    await failPayment(payment, {
      gatewayResponse: { reason: 'Superseded because the booking amount changed' },
    });
    payment = null;
    reused = false;
  }

  // SSLCommerz checkout sessions expire and bind callback URLs at initiation
  // time. Retire stale pending attempts or attempts created for a different
  // SERVER_URL so customers are never sent to an expired session or dead tunnel.
  if (payment && getStoredGatewayPageUrl(payment)) {
    const storedCallbackOrigin = getStoredCallbackOrigin(payment);
    const isFresh = isPendingCheckoutFresh(payment);
    const callbackMatchesCurrentServer =
      storedCallbackOrigin === config.serverUrl.replace(/\/+$/, '');

    if (!isFresh || !callbackMatchesCurrentServer) {
      await failPayment(payment, {
        gatewayResponse: {
          reason: isFresh
            ? 'Superseded because the payment server callback URL changed'
            : 'Superseded because the previous SSLCommerz checkout session expired',
        },
      });
      payment = null;
      reused = false;
    }
  }

  if (!payment) {
    for (let attempt = 0; attempt < MAX_TRANSACTION_ID_ATTEMPTS; attempt += 1) {
      try {
        payment = await Payment.create({
          bookingId: booking._id,
          customerId: booking.customerId,
          managerId: booking.managerId,
          transactionId: generateTransactionId(),
          amount,
          currency: 'BDT',
          status: 'Pending',
          paymentMethod: data.paymentMethod,
        });
        reused = false;
        break;
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;

        const racingPayment = await Payment.findOne({
          bookingId: booking._id,
          status: 'Pending',
        });

        if (racingPayment) {
          if (Math.abs(racingPayment.amount - amount) <= 0.01) {
            payment = racingPayment;
            reused = true;
            break;
          }

          throw new AppError(409, 'A payment for this booking is already in progress');
        }

        // Otherwise it was a transaction ID collision; retry with a new one.
      }
    }

    if (!payment) {
      throw new AppError(500, 'Could not generate a unique transaction ID. Please try again.');
    }

    if (!reused) {
      await Booking.updateOne(
        { _id: booking._id, paymentStatus: 'Failed' },
        { $set: { paymentStatus: 'Pending' } },
      );
    }
  }

  // Close the race where another request completes a payment between our first
  // check and pending payment creation. The unique pending index prevents a
  // second pending row, and this check prevents creating one after a Paid or
  // Refunded row already exists.
  const [settledElsewhere, latestBooking] = await Promise.all([
    Payment.findOne({
      bookingId: booking._id,
      _id: { $ne: payment._id },
      status: { $in: ['Paid', 'Refunded'] },
    })
      .select('status')
      .lean(),
    Booking.findById(booking._id).select('paymentStatus').lean(),
  ]);

  const settledStatus = settledElsewhere?.status ?? latestBooking?.paymentStatus;

  if (settledStatus === 'Paid' || settledStatus === 'Refunded') {
    if (reused) {
      await failPayment(payment, {
        gatewayResponse: {
          reason: `Superseded by existing ${settledStatus.toLowerCase()} payment`,
        },
      });
    } else {
      await Payment.deleteOne({ _id: payment._id, status: 'Pending' });
    }

    throw new AppError(
      409,
      settledStatus === 'Refunded'
        ? 'This booking payment has already been refunded'
        : 'This booking has already been paid',
    );
  }

  let gatewayPageURL = getStoredGatewayPageUrl(payment);

  if (!gatewayPageURL) {
    const initiation = await initiatePaymentOnce(String(payment._id), {
      transactionId: payment.transactionId,
      amount: payment.amount,
      currency: payment.currency || 'BDT',
      bookingId: String(booking._id),
      customerId: String(payment.customerId),
      customerName: customer?.name || user.name || 'CaterPro Customer',
      customerEmail: customer?.email || user.email || 'customer@caterpro.local',
      customerPhone: customer?.phone || user.phone || '',
      customerAddress: customer?.address || user.address || booking.eventLocation || 'Dhaka',
      productName: cateringPackage?.name || booking.packageSnapshot?.name || 'Catering Package',
      productCategory: cateringPackage?.category || booking.packageSnapshot?.category || 'Catering',
      guestCount: booking.guestCount,
    });

    if (!initiation.success || !initiation.gatewayPageURL) {
      const latestPayment = await Payment.findById(payment._id);
      const concurrentUrl = latestPayment ? getStoredGatewayPageUrl(latestPayment) : '';

      if (latestPayment?.status === 'Paid') {
        throw new AppError(409, 'This booking has already been paid');
      }

      if (latestPayment?.status === 'Pending' && concurrentUrl) {
        // A concurrent request for the same pending payment already created the session.
        payment = latestPayment;
        gatewayPageURL = concurrentUrl;
      } else {
        await failPayment(payment, { gatewayResponse: initiation.raw });
        throw new AppError(502, initiation.message || 'Unable to initiate payment with SSLCommerz');
      }
    } else {
      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: payment._id, status: 'Pending' },
        {
          $set: {
            gatewayResponse: {
              ...initiation.raw,
              callbackOrigin: config.serverUrl.replace(/\/+$/, ''),
            },
          },
        },
        { new: true },
      );

      if (!updatedPayment) {
        const latestPayment = await Payment.findById(payment._id);

        if (latestPayment?.status === 'Paid') {
          throw new AppError(409, 'This booking has already been paid');
        }

        throw new AppError(
          409,
          'Payment status changed while starting checkout. Please try again.',
        );
      }

      payment = updatedPayment;
      gatewayPageURL = initiation.gatewayPageURL;
    }
  }

  return sendSuccess(
    res,
    {
      payment: toPaymentObject(payment),
      gateway: {
        provider: 'SSLCommerz',
        mode: config.mode,
        gatewayPageURL,
      },
    },
    {
      statusCode: reused ? 200 : 201,
      message: reused ? 'Existing pending payment returned' : 'Payment initiated successfully',
    },
  );
});

export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const data = validate(verifyPaymentSchema, req.body);

  const payment = await Payment.findOne({ transactionId: data.transactionId });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  const role = normalizeRole(user.role);

  if (String(payment.customerId) !== user.id && role !== 'ADMIN') {
    throw new AppError(403, 'You do not have access to this payment');
  }

  // Failed attempts are re-checked with the gateway too, so a payment completed
  // on a superseded checkout session can still be recovered through verify.
  if (payment.status === 'Paid' || payment.status === 'Refunded') {
    return sendSuccess(res, toPaymentObject(payment), {
      message:
        payment.status === 'Paid'
          ? 'Payment verified successfully'
          : `Payment status is ${payment.status}`,
    });
  }

  const result = await syncPaymentWithGateway(payment._id);

  if (!result.verified) {
    throw new AppError(
      503,
      'Payment gateway verification is temporarily unavailable. Please try again shortly.',
    );
  }

  return sendSuccess(res, toPaymentObject(result.payment), {
    message:
      result.payment.status === 'Paid'
        ? 'Payment verified successfully'
        : `Payment status updated to ${result.payment.status}`,
  });
});

export const sslcommerzSuccess = asyncHandler(async (req: Request, res: Response) => {
  const transactionId = getStringField(req.body, 'tran_id');
  const valId = getStringField(req.body, 'val_id');

  if (!transactionId) {
    return res.redirect(303, getClientPaymentsRedirectUrl('pending'));
  }

  const payment = await Payment.findOne({ transactionId });

  if (!payment) {
    return res.redirect(303, getClientPaymentsRedirectUrl('failed', transactionId));
  }

  let outcome: CallbackOutcome = 'pending';

  try {
    const result = await syncPaymentWithGateway(payment._id, { valId: valId || undefined });

    if (result.payment.status === 'Paid') outcome = 'success';
    else if (result.payment.status === 'Refunded') outcome = 'refunded';
    else if (result.payment.status === 'Failed') outcome = 'failed';
    else outcome = 'pending';
  } catch (error) {
    console.error('SSLCommerz success callback verification failed:', error);
    const latest = await Payment.findById(payment._id)
      .select('status')
      .lean()
      .catch(() => null);

    if (latest?.status === 'Paid') outcome = 'success';
    else if (latest?.status === 'Refunded') outcome = 'refunded';
    else if (latest?.status === 'Failed') outcome = 'failed';
    else outcome = 'pending';
  }

  return res.redirect(
    303,
    getClientPaymentRedirectUrl(String(payment.bookingId), outcome, payment.transactionId),
  );
});

async function handleFailureCallback(
  req: Request,
  res: Response,
  fallbackOutcome: 'failed' | 'cancelled',
) {
  const transactionId = getStringField(req.body, 'tran_id');
  const valId = getStringField(req.body, 'val_id');

  if (!transactionId) {
    return res.redirect(303, getClientPaymentsRedirectUrl(fallbackOutcome));
  }

  const payment = await Payment.findOne({ transactionId });

  if (!payment) {
    return res.redirect(303, getClientPaymentsRedirectUrl(fallbackOutcome, transactionId));
  }

  let outcome: CallbackOutcome = fallbackOutcome;

  try {
    const result = await syncPaymentWithGateway(payment._id, { valId: valId || undefined });

    if (result.payment.status === 'Paid') outcome = 'success';
    else if (result.payment.status === 'Refunded') outcome = 'refunded';
    else outcome = fallbackOutcome;
  } catch (error) {
    console.error('SSLCommerz failure callback verification failed:', error);
    const latest = await Payment.findById(payment._id)
      .select('status')
      .lean()
      .catch(() => null);

    if (latest?.status === 'Paid') outcome = 'success';
    else if (latest?.status === 'Refunded') outcome = 'refunded';
  }

  return res.redirect(
    303,
    getClientPaymentRedirectUrl(String(payment.bookingId), outcome, payment.transactionId),
  );
}

export const sslcommerzFail = asyncHandler(async (req: Request, res: Response) => {
  return handleFailureCallback(req, res, 'failed');
});

export const sslcommerzCancel = asyncHandler(async (req: Request, res: Response) => {
  return handleFailureCallback(req, res, 'cancelled');
});

export const sslcommerzIpn = asyncHandler(async (req: Request, res: Response) => {
  const transactionId = getStringField(req.body, 'tran_id');
  const valId = getStringField(req.body, 'val_id');

  if (!transactionId) {
    throw new AppError(400, 'Missing transaction ID');
  }

  const payment = await Payment.findOne({ transactionId });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (payment.status === 'Paid' || payment.status === 'Refunded') {
    return sendSuccess(
      res,
      {
        received: true,
        transactionId: payment.transactionId,
        status: payment.status,
        paymentStatus: payment.status,
      },
      { message: 'IPN processed successfully' },
    );
  }

  let result;

  try {
    result = await syncPaymentWithGateway(payment._id, { valId: valId || undefined });
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('SSLCommerz IPN verification failed:', error);
    throw new AppError(503, 'Payment verification is temporarily unavailable');
  }

  if (!result.verified) {
    throw new AppError(503, 'Payment gateway verification is temporarily unavailable');
  }

  return sendSuccess(
    res,
    {
      received: true,
      transactionId: result.payment.transactionId,
      status: result.payment.status,
      paymentStatus: result.payment.status,
    },
    { message: 'IPN processed successfully' },
  );
});

export const getPaymentHistory = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();
  const bookingIdQuery = getQueryString(req.query.bookingId);

  if (status && !PAYMENT_STATUSES.includes(status as PaymentStatus)) {
    throw new AppError(400, `Status must be one of: ${PAYMENT_STATUSES.join(', ')}`);
  }

  if (bookingIdQuery && !isValidObjectId(bookingIdQuery)) {
    throw new AppError(400, 'Invalid bookingId');
  }

  const filter: Record<string, unknown> = {
    customerId: new mongoose.Types.ObjectId(user.id),
  };

  if (status) filter.status = status;
  if (bookingIdQuery) filter.bookingId = new mongoose.Types.ObjectId(bookingIdQuery);

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .select('-gatewayResponse')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(
        'bookingId',
        'eventType eventDate eventLocation guestCount totalAmount bookingStatus packageSnapshot',
      )
      .populate('managerId', 'name email phone')
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    payments.map((payment) => serializePayment(payment as unknown as Record<string, unknown>)),
    {
      pagination: buildPagination(page, limit, total),
    },
  );
});

export const getPayments = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const role = normalizeRole(user.role);
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();
  const customerIdQuery = getQueryString(req.query.customerId);
  const managerIdQuery = getQueryString(req.query.managerId);

  if (status && !PAYMENT_STATUSES.includes(status as PaymentStatus)) {
    throw new AppError(400, `Status must be one of: ${PAYMENT_STATUSES.join(', ')}`);
  }

  const filter: Record<string, unknown> = {};

  if (role === 'ADMIN') {
    if (customerIdQuery) {
      if (!isValidObjectId(customerIdQuery)) throw new AppError(400, 'Invalid customerId');
      filter.customerId = new mongoose.Types.ObjectId(customerIdQuery);
    }
    if (managerIdQuery) {
      if (!isValidObjectId(managerIdQuery)) throw new AppError(400, 'Invalid managerId');
      filter.managerId = new mongoose.Types.ObjectId(managerIdQuery);
    }
  } else {
    filter.managerId = new mongoose.Types.ObjectId(user.id);
  }

  if (status) filter.status = status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .select('-gatewayResponse')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(PAYMENT_POPULATE)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    payments.map((payment) => serializePayment(payment as unknown as Record<string, unknown>)),
    {
      pagination: buildPagination(page, limit, total),
    },
  );
});

export const getPaymentById = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Payment not found');
  }

  const payment = await Payment.findById(id).select('-gatewayResponse').populate(PAYMENT_POPULATE);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(payment.customerId) === user.id;
  const isManager = refId(payment.managerId) === user.id;

  if (role !== 'ADMIN' && !isCustomer && !isManager) {
    throw new AppError(403, 'You do not have access to this payment');
  }

  return sendSuccess(res, toPaymentObject(payment));
});
