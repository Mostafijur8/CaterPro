import { z } from 'zod';
import { contactStatusSchema } from './common.js';

const phonePattern = /^\+?[\d\s()-]+$/;

export const createContactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be 100 characters or fewer'),
  email: z.string().trim().email('Invalid email address').max(254),
  phone: z
    .string()
    .trim()
    .max(24, 'Phone must be 24 characters or fewer')
    .refine((value) => value === '' || phonePattern.test(value), 'Invalid phone number')
    .optional()
    .default(''),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(150, 'Subject must be 150 characters or fewer'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(3000, 'Message must be 3000 characters or fewer'),
});

export const updateContactMessageSchema = z
  .object({
    status: contactStatusSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
