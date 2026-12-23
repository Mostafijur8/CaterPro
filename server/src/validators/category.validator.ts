import { z } from 'zod';
import { MAX_IMAGE_SOURCE_LENGTH, isValidImageSource } from './common.js';

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Category name must be at least 2 characters')
  .max(60, 'Category name must be 60 characters or fewer');

const descriptionSchema = z
  .string()
  .trim()
  .max(500, 'Description must be 500 characters or fewer');

const imageSchema = z
  .string()
  .trim()
  .max(MAX_IMAGE_SOURCE_LENGTH, 'Image is too large')
  .refine(
    (value) => value === '' || isValidImageSource(value),
    'Image must be a valid URL or uploaded image',
  )
  .optional();

export const createCategorySchema = z.object({
  name: nameSchema,
  description: descriptionSchema.optional().default(''),
  image: imageSchema.default(''),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema.optional(),
    image: imageSchema,
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
