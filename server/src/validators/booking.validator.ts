import { z } from 'zod';
import { bookingStatusSchema, objectIdSchema } from './common.js';

const futureDateSchema = z.coerce
  .date()
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid event date')
  .refine((date) => date.getTime() > Date.now(), 'Event date must be in the future');

const eventTypeSchema = z
  .string()
  .trim()
  .min(2, 'Event type must be at least 2 characters')
  .max(100, 'Event type must be 100 characters or fewer');

const eventLocationSchema = z
  .string()
  .trim()
  .min(2, 'Event location must be at least 2 characters')
  .max(255, 'Event location must be 255 characters or fewer');

const guestCountSchema = z.coerce
  .number()
  .int('Guest count must be a whole number')
  .min(1, 'Guest count must be at least 1')
  .max(200_000, 'Guest count is too large');

const specialRequirementsSchema = z
  .string()
  .trim()
  .max(2000, 'Special requirements must be 2000 characters or fewer');

export const createBookingSchema = z
  .object({
    packageId: objectIdSchema,
    eventType: eventTypeSchema,
    eventDate: futureDateSchema,
    eventLocation: eventLocationSchema,
    guestCount: guestCountSchema,
    specialRequirements: specialRequirementsSchema.optional().default(''),
  })
  .strict();

export const updateBookingSchema = z
  .object({
    eventType: eventTypeSchema.optional(),
    eventDate: futureDateSchema.optional(),
    eventLocation: eventLocationSchema.optional(),
    guestCount: guestCountSchema.optional(),
    specialRequirements: specialRequirementsSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const updateBookingStatusSchema = z
  .object({
    bookingStatus: bookingStatusSchema,
  })
  .strict();

export const reviewBookingSchema = z.object({
  isSuspicious: z.boolean({
    error: 'isSuspicious must be true or false',
  }),
  adminNotes: z
    .string()
    .trim()
    .max(2000, 'Admin notes must be 2000 characters or fewer')
    .optional()
    .default(''),
}).strict();
