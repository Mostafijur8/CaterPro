import { z } from 'zod';
import { BOOKING_PAYMENT_STATUSES, BOOKING_STATUSES } from '../models/booking.model.js';
import { PAYMENT_STATUSES } from '../models/payment.model.js';
import { CONTACT_MESSAGE_STATUSES } from '../models/contactMessage.model.js';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid ID');

export const bookingStatusSchema = z.enum(BOOKING_STATUSES as [string, ...string[]]);
export const bookingPaymentStatusSchema = z.enum(
  BOOKING_PAYMENT_STATUSES as [string, ...string[]],
);
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES as [string, ...string[]]);
export const contactStatusSchema = z.enum(CONTACT_MESSAGE_STATUSES as [string, ...string[]]);
