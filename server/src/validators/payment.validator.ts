import { z } from 'zod';
import { objectIdSchema } from './common.js';

export const createPaymentSchema = z.object({
  bookingId: objectIdSchema,
  paymentMethod: z
    .string()
    .trim()
    .min(2, 'Payment method must be at least 2 characters')
    .max(50, 'Payment method must be 50 characters or fewer')
    .optional()
    .default('Sandbox'),
});

export const verifyPaymentSchema = z.object({
  transactionId: z.string().trim().min(5, 'Transaction ID is required').max(120),
  payload: z.string().min(10, 'Gateway payload is required'),
  signature: z
    .string()
    .trim()
    .regex(/^[a-f\d]{64}$/i, 'Invalid gateway signature'),
});

export const gatewayPayloadSchema = z.object({
  transactionId: z.string().trim().min(5).max(120),
  bookingId: objectIdSchema,
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  status: z.enum(['Paid', 'Failed', 'Refunded']),
  gatewayTransactionId: z.string().trim().max(120).optional(),
  issuedAt: z.string().trim().max(60).optional(),
});
