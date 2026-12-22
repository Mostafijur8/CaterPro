import { z } from 'zod';
import { objectIdSchema } from './common.js';

const ratingSchema = z.coerce
  .number()
  .int('Rating must be a whole number')
  .min(1, 'Rating must be between 1 and 5')
  .max(5, 'Rating must be between 1 and 5');

const commentSchema = z
  .string()
  .trim()
  .min(2, 'Comment must be at least 2 characters')
  .max(2000, 'Comment must be 2000 characters or fewer');

export const createReviewSchema = z.object({
  packageId: objectIdSchema.optional(),
  rating: ratingSchema,
  comment: commentSchema,
});

export const updateReviewSchema = z
  .object({
    rating: ratingSchema.optional(),
    comment: commentSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });
