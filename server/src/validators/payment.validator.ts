import { z } from 'zod';
import { objectIdSchema } from './common.js';

export const createPaymentSchema = z
  .object({
    bookingId: objectIdSchema,
    paymentMethod: z
      .string()
      .trim()
      .min(2, 'Payment method must be at least 2 characters')
      .max(50, 'Payment method must be 50 characters or fewer')
      .optional()
      .default('SSLCommerz'),
  })
  // Reject client-supplied amounts, prices, currency, or status fields outright.
  .strict();

export const verifyPaymentSchema = z
  .object({
    transactionId: z.string().trim().min(5, 'Transaction ID is required').max(120),
  })
  .strict();
