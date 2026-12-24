import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Package from '../models/package.model.js';
import Review from '../models/review.model.js';
import Booking from '../models/booking.model.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  getParam,
  isValidObjectId,
  parsePagination,
  sendSuccess,
  validate,
} from '../utils/http.js';
import { normalizeRole } from '../utils/roles.js';
import { createReviewSchema, updateReviewSchema } from '../validators/review.validator.js';

const REVIEW_POPULATE = [
  { path: 'userId', select: 'name image' },
  { path: 'packageId', select: 'name category images' },
];

function refId(value: unknown): string {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
}

export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const paramPackageId = getParam(req, 'packageId');
  const body = {
    ...(req.body as Record<string, unknown>),
    ...(paramPackageId ? { packageId: paramPackageId } : {}),
  };
  const data = validate(createReviewSchema, body);

  if (!data.packageId) {
    throw new AppError(400, 'packageId is required');
  }

  const cateringPackage = await Package.findOne({
    _id: data.packageId,
    isActive: true,
  }).select('_id');

  if (!cateringPackage) {
    throw new AppError(404, 'Package not found');
  }

  const completedBooking = await Booking.exists({
    packageId: cateringPackage._id,
    customerId: new mongoose.Types.ObjectId(user.id),
    bookingStatus: 'Completed',
  });

  if (!completedBooking) {
    throw new AppError(403, 'You can review a package only after your booking is completed');
  }

  const existingReview = await Review.findOne({
    packageId: cateringPackage._id,
    userId: new mongoose.Types.ObjectId(user.id),
  });

  if (existingReview) {
    throw new AppError(409, 'You have already reviewed this package');
  }

  const review = await Review.create({
    packageId: cateringPackage._id,
    userId: new mongoose.Types.ObjectId(user.id),
    rating: data.rating,
    comment: data.comment,
  });

  await review.populate(REVIEW_POPULATE);

  return sendSuccess(res, review, {
    statusCode: 201,
    message: 'Review created successfully',
  });
});

export const getPackageReviews = asyncHandler(async (req: Request, res: Response) => {
  const packageId = getParam(req, 'packageId') ?? getParam(req, 'id');

  if (!isValidObjectId(packageId)) {
    throw new AppError(400, 'Invalid packageId');
  }

  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const packageObjectId = new mongoose.Types.ObjectId(packageId);

  const [exists, reviews, summaryRows] = await Promise.all([
    Package.exists({ _id: packageId, isActive: true }),
    Review.find({ packageId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('userId', 'name image')
      .lean(),
    Review.aggregate([
      { $match: { packageId: packageObjectId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  if (!exists) {
    throw new AppError(404, 'Package not found');
  }

  const summary = summaryRows[0];
  const total = summary?.reviewCount ?? 0;

  return sendSuccess(res, reviews, {
    pagination: buildPagination(page, limit, total),
    extra: {
      summary: {
        averageRating: summary ? Math.round(summary.averageRating * 10) / 10 : 0,
        reviewCount: total,
      },
    },
  });
});

export const getReviewById = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Review not found');
  }

  const review = await Review.findById(id).populate(REVIEW_POPULATE).lean();

  if (!review) {
    throw new AppError(404, 'Review not found');
  }

  return sendSuccess(res, review);
});

export const getMyReviews = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });

  const filter = { userId: new mongoose.Types.ObjectId(user.id) };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('packageId', 'name category images pricePerPerson')
      .lean(),
    Review.countDocuments(filter),
  ]);

  return sendSuccess(res, reviews, {
    pagination: buildPagination(page, limit, total),
  });
});

export const updateReview = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Review not found');
  }

  const review = await Review.findById(id);

  if (!review) {
    throw new AppError(404, 'Review not found');
  }

  const role = normalizeRole(user.role);
  const isOwner = refId(review.userId) === user.id;

  if (role !== 'ADMIN' && !isOwner) {
    throw new AppError(403, 'You can only update your own review');
  }

  const data = validate(updateReviewSchema, req.body);

  if (data.rating !== undefined) review.rating = data.rating;
  if (data.comment !== undefined) review.comment = data.comment;

  await review.save();
  await review.populate(REVIEW_POPULATE);

  return sendSuccess(res, review, { message: 'Review updated successfully' });
});

export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Review not found');
  }

  const review = await Review.findById(id);

  if (!review) {
    throw new AppError(404, 'Review not found');
  }

  const role = normalizeRole(user.role);
  const isOwner = refId(review.userId) === user.id;

  if (role !== 'ADMIN' && !isOwner) {
    throw new AppError(403, 'You can only delete your own review');
  }

  await review.deleteOne();

  return sendSuccess(res, { _id: review._id }, { message: 'Review deleted successfully' });
});
