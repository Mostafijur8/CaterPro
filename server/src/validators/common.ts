import { z } from 'zod';
import { BOOKING_PAYMENT_STATUSES, BOOKING_STATUSES } from '../models/booking.model.js';
import { PAYMENT_STATUSES } from '../models/payment.model.js';
import { CONTACT_MESSAGE_STATUSES } from '../models/contactMessage.model.js';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, 'Invalid ID');

export const MAX_IMAGE_SOURCE_LENGTH = 4_000_000;

export function isValidImageSource(value: string): boolean {
  if (value.startsWith('/')) return true;

  if (value.startsWith('data:image/')) {
    const commaIndex = value.indexOf(',');
    if (commaIndex === -1) return false;
    const header = value.slice(0, commaIndex);
    return (
      /^data:image\/(?:png|jpe?g|webp|gif|avif);base64$/i.test(header) &&
      value.length > commaIndex + 1
    );
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export const bookingStatusSchema = z.enum(BOOKING_STATUSES as [string, ...string[]]);
export const bookingPaymentStatusSchema = z.enum(
  BOOKING_PAYMENT_STATUSES as [string, ...string[]],
);
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES as [string, ...string[]]);
export const contactStatusSchema = z.enum(CONTACT_MESSAGE_STATUSES as [string, ...string[]]);
