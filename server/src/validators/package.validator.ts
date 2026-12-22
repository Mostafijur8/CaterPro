import { z } from 'zod';
import { objectIdSchema } from './common.js';

export const PACKAGE_CATEGORIES = ['Wedding', 'Corporate', 'Birthday', 'Outdoor', 'Family'] as const;

const nameSchema = z
  .string()
  .trim()
  .min(3, 'Package name must be at least 3 characters')
  .max(120, 'Package name must be 120 characters or fewer');

const descriptionSchema = z
  .string()
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(3000, 'Description must be 3000 characters or fewer');

const categorySchema = z.enum(PACKAGE_CATEGORIES, {
  message: `Category must be one of: ${PACKAGE_CATEGORIES.join(', ')}`,
});

const priceSchema = z.coerce
  .number()
  .positive('Price per person must be greater than 0')
  .max(1_000_000, 'Price per person is too large');

const minGuestsSchema = z.coerce
  .number()
  .int('Minimum guests must be a whole number')
  .min(1, 'Minimum guests must be at least 1')
  .max(100_000, 'Minimum guests is too large');

const imagesSchema = z
  .array(z.string().trim().url('Each image must be a valid URL').max(1000))
  .max(10, 'A package can have at most 10 images');

export const createPackageSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  category: categorySchema,
  pricePerPerson: priceSchema,
  minGuests: minGuestsSchema,
  images: imagesSchema.optional().default([]),
  isActive: z.boolean().optional().default(true),
  manager: objectIdSchema.optional(),
});

export const updatePackageSchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema.optional(),
    category: categorySchema.optional(),
    pricePerPerson: priceSchema.optional(),
    minGuests: minGuestsSchema.optional(),
    images: imagesSchema.optional(),
    isActive: z.boolean().optional(),
    manager: objectIdSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
