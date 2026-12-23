import { z } from 'zod';
import {
  MAX_IMAGE_SOURCE_LENGTH,
  isValidImageSource,
  objectIdSchema,
} from './common.js';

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
  .array(
    z
      .string()
      .trim()
      .max(MAX_IMAGE_SOURCE_LENGTH, 'Each image is too large')
      .refine(
        isValidImageSource,
        'Each image must be a valid image URL or uploaded image',
      ),
  )
  .max(10, 'A package can have at most 10 images');

const menuItemsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Menu item cannot be empty')
      .max(120, 'Each menu item must be 120 characters or fewer'),
  )
  .max(50, 'A package can have at most 50 menu items');

const additionalInfoSchema = z
  .string()
  .trim()
  .max(2000, 'Additional information must be 2000 characters or fewer');

export const createPackageSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  category: categorySchema,
  pricePerPerson: priceSchema,
  minGuests: minGuestsSchema,
  images: imagesSchema.optional().default([]),
  menuItems: menuItemsSchema.optional().default([]),
  additionalInfo: additionalInfoSchema.optional().default(''),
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
    menuItems: menuItemsSchema.optional(),
    additionalInfo: additionalInfoSchema.optional(),
    isActive: z.boolean().optional(),
    manager: objectIdSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
