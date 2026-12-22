import crypto from 'node:crypto';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Booking from '../models/booking.model.js';
import Payment, { PAYMENT_STATUSES, type PaymentStatus } from '../models/payment.model.js';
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
  signGatewayPayload,
  verifyGatewaySignature,
  verifyGatewaySignatureBuffer,
} from '../utils/paymentGateway.js';
import { normalizeRole } from '../utils/roles.js';
import {
  createPaymentSchema,
  gatewayPayloadSchema,
  verifyPaymentSchema,
} from '../validators/payment.validator.js';

const PAYMENT_POPULATE = [
  { path: 'bookingId', select: 'eventType eventDate eventLocation guestCount totalAmount bookingStatus packageSnapshot' },
  { path: 'customerId', select: 'name email phone' },
  { path: 'managerId', select: 'name email phone' },
];

type GatewayResultPayload = ReturnType<typeof gatewayPayloadSchema.parse>;

function refId(value: unknown): string {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
}

function parseSignedGatewayPayload(payload: string, signature: string): GatewayResultPayload {
  if (!verifyGatewaySignature(payload, signature)) {
    throw new AppError(400, 'Invalid payment gateway signature');
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new AppError(400, 'Invalid payment gateway payload');
  }

  return validate(gatewayPayloadSchema, decoded);
}

async function applyGatewayResult(paymentId: mongoose.Types.ObjectId, payload: GatewayResultPayload) {
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  if (payload.transactionId !== payment.transactionId) {
    throw new AppError(400, 'Transaction ID does not match the payment');
  }

  if (payload.bookingId !== String(payment.bookingId)) {
    throw new AppError(400, 'Booking ID does not match the payment');
  }

  if (Math.abs(Number(payload.amount) - payment.amount) > 0.001) {
    throw new AppError(400, 'Payment amount does not match');
  }

  const booking = await Booking.findById(payment.bookingId);

  if (!booking) {
    throw new AppError(404, 'Related booking not found');
  }

  if (Math.abs(booking.totalAmount - payment.amount) > 0.001) {
    throw new AppError(400, 'Payment amount does not match the booking total');
  }

  if (payload.status === 'Paid') {
    if (payment.paymentStatus === 'Paid') {
      return payment;
    }

    if (payment.paymentStatus !== 'Pending') {
      throw new AppError(409, `Payment cannot be marked as paid from status ${payment.paymentStatus}`);
    }

    if (booking.bookingStatus !== 'Completed') {
      throw new AppError(400, 'Payment can only be completed after the event is completed');
    }

    const duplicatePaid = await Payment.exists({
      bookingId: payment.bookingId,
      paymentStatus: 'Paid',
      _id: { $ne: payment._id },
    });

    if (duplicatePaid) {
      throw new AppError(409, 'This booking already has a successful payment');
    }

    let updatedPayment;

    try {
      updatedPayment = await Payment.findOneAndUpdate(
        { _id: payment._id, paymentStatus: 'Pending' },
        {
          $set: {
            paymentStatus: 'Paid',
            paidAt: new Date(),
            gatewayTransactionId: payload.gatewayTransactionId,
            gatewayResponse: payload,
          },
        },
        { new: true },
      );
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000) {
        throw new AppError(409, 'This booking already has a successful payment');
      }
      throw error;
    }

    if (!updatedPayment) {
      const latest = await Payment.findById(payment._id);

      if (latest?.paymentStatus === 'Paid') return latest;

      throw new AppError(409, 'Payment is no longer pending');
    }

    await Booking.updateOne({ _id: booking._id }, { $set: { paymentStatus: 'Paid' } });

    return updatedPayment;
  }

  if (payload.status === 'Failed') {
    if (payment.paymentStatus === 'Failed') return payment;

    if (payment.paymentStatus !== 'Pending') {
      throw new AppError(409, `Payment cannot be marked as failed from status ${payment.paymentStatus}`);
    }

    const updatedPayment = await Payment.findOneAndUpdate(
      { _id: payment._id, paymentStatus: 'Pending' },
      {
        $set: {
          paymentStatus: 'Failed',
          gatewayTransactionId: payload.gatewayTransactionId,
          gatewayResponse: payload,
        },
      },
      { new: true },
    );

    if (!updatedPayment) {
      const latest = await Payment.findById(payment._id);
      if (latest?.paymentStatus === 'Failed') return latest;
      throw new AppError(409, 'Payment is no longer pending');
    }

    await Booking.updateOne({ _id: booking._id }, { $set: { paymentStatus: 'Failed' } });

    return updatedPayment;
  }

  // Refunded
  if (payment.paymentStatus === 'Refunded') return payment;

  if (payment.paymentStatus !== 'Paid') {
    throw new AppError(409, 'Only paid payments can be refunded');
  }

  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, paymentStatus: 'Paid' },
    {
      $set: {
        paymentStatus: 'Refunded',
        gatewayTransactionId: payload.gatewayTransactionId,
        gatewayResponse: payload,
      },
    },
    { new: true },
  );

  if (!updatedPayment) {
    const latest = await Payment.findById(payment._id);
    if (latest?.paymentStatus === 'Refunded') return latest;
    throw new AppError(409, 'Payment is no longer in a paid state');
  }

  await Booking.updateOne({ _id: booking._id }, { $set: { paymentStatus: 'Refunded' } });

  return updatedPayment;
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

  if (booking.bookingStatus !== 'Completed') {
    throw new AppError(400, 'Payment is allowed only after the event is completed');
  }

  if (booking.paymentStatus === 'Paid') {
    throw new AppError(409, 'This booking has already been paid');
  }

  if (booking.paymentStatus === 'Refunded') {
    throw new AppError(409, 'This booking payment has already been refunded');
  }

  const paidPayment = await Payment.exists({
    bookingId: booking._id,
    paymentStatus: 'Paid',
  });

  if (paidPayment) {
    throw new AppError(409, 'This booking has already been paid');
  }

  let payment = await Payment.findOne({
    bookingId: booking._id,
    paymentStatus: 'Pending',
  });
  let reused = Boolean(payment);

  if (!payment) {
    const transactionId = `PAY-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId,
      managerId: booking.managerId,
      amount: booking.totalAmount,
      currency: 'BDT',
      transactionId,
      paymentMethod: data.paymentMethod,
      paymentStatus: 'Pending',
    });

    reused = false;
  }

  const mode = (process.env.PAYMENT_GATEWAY_MODE || 'sandbox').trim().toLowerCase();

  let gateway: Record<string, unknown> = { mode };

  if (mode === 'sandbox') {
    const payloadData = {
      transactionId: payment.transactionId,
      bookingId: String(payment.bookingId),
      amount: payment.amount,
      status: 'Paid',
      gatewayTransactionId: `GW-${payment.transactionId}`,
      issuedAt: new Date().toISOString(),
    };
    const payload = Buffer.from(JSON.stringify(payloadData), 'utf8').toString('base64url');
    const signature = signGatewayPayload(payload);

    gateway = {
      mode: 'sandbox',
      payload,
      signature,
      instructions:
        'Sandbox gateway simulator: send transactionId, payload and signature to POST /api/payments/verify.',
    };
  }

  return sendSuccess(
    res,
    { payment, gateway },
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

  const payload = parseSignedGatewayPayload(data.payload, data.signature);
  const updatedPayment = await applyGatewayResult(payment._id, payload);

  return sendSuccess(
    res,
    updatedPayment,
    {
      message:
        updatedPayment.paymentStatus === 'Paid'
          ? 'Payment verified successfully'
          : `Payment status updated to ${updatedPayment.paymentStatus}`,
    },
  );
});

export const paymentWebhook = asyncHandler(async (req: Request, res: Response) => {
  const headerValue = req.headers['x-payment-signature'];
  const signature = Array.isArray(headerValue) ? headerValue[0] : headerValue;

  if (!signature) {
    throw new AppError(401, 'Missing webhook signature');
  }

  const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');

  if (!verifyGatewaySignatureBuffer(rawBody, signature)) {
    throw new AppError(401, 'Invalid webhook signature');
  }

  let parsedBody: unknown;

  try {
    parsedBody = JSON.parse(rawBody.toString('utf8'));
  } catch {
    throw new AppError(400, 'Invalid webhook JSON payload');
  }

  const payload = validate(gatewayPayloadSchema, parsedBody);
  const payment = await Payment.findOne({ transactionId: payload.transactionId });

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  const updatedPayment = await applyGatewayResult(payment._id, payload);

  return sendSuccess(res, {
    received: true,
    transactionId: updatedPayment.transactionId,
    paymentStatus: updatedPayment.paymentStatus,
  }, {
    message: 'Webhook processed successfully',
  });
});

export const getPaymentHistory = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();

  if (status && !PAYMENT_STATUSES.includes(status as PaymentStatus)) {
    throw new AppError(400, `Status must be one of: ${PAYMENT_STATUSES.join(', ')}`);
  }

  const filter: Record<string, unknown> = {
    customerId: new mongoose.Types.ObjectId(user.id),
  };

  if (status) filter.paymentStatus = status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('bookingId', 'eventType eventDate eventLocation guestCount totalAmount bookingStatus packageSnapshot')
      .populate('managerId', 'name email phone')
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(res, payments, {
    pagination: buildPagination(page, limit, total),
  });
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

  if (status) filter.paymentStatus = status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(PAYMENT_POPULATE)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return sendSuccess(res, payments, {
    pagination: buildPagination(page, limit, total),
  });
});

export const getPaymentById = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Payment not found');
  }

  const payment = await Payment.findById(id).populate(PAYMENT_POPULATE);

  if (!payment) {
    throw new AppError(404, 'Payment not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(payment.customerId) === user.id;
  const isManager = refId(payment.managerId) === user.id;

  if (role !== 'ADMIN' && !isCustomer && !isManager) {
    throw new AppError(403, 'You do not have access to this payment');
  }

  return sendSuccess(res, payment);
});
