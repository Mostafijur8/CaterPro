import { Router } from 'express';
import {
  createReview,
  deleteReview,
  getMyReviews,
  getPackageReviews,
  getReviewById,
  updateReview,
} from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

// Mounted at /api/packages/:packageId/reviews
export const packageReviewRouter = Router({ mergeParams: true });

packageReviewRouter.get('/', getPackageReviews);
packageReviewRouter.post('/', requireAuth, createReview);

// Mounted at /api/reviews
const router = Router();

router.get('/package/:packageId', getPackageReviews);
router.get('/my-reviews', requireAuth, getMyReviews);
router.post('/', requireAuth, createReview);
router.get('/:id', getReviewById);
router.patch('/:id', requireAuth, updateReview);
router.delete('/:id', requireAuth, deleteReview);

export default router;
