import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Package from '../models/package.model.js';
import User from '../models/user.model.js';
import Booking from '../models/booking.model.js';
import Review from '../models/review.model.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  escapeRegex,
  getParam,
  getQueryString,
  isValidObjectId,
  parsePagination,
  sendSuccess,
  validate,
} from '../utils/http.js';
import { normalizeRole } from '../utils/roles.js';
import { createPackageSchema, updatePackageSchema } from '../validators/package.validator.js';

const PACKAGE_FIELDS =
  'name description category pricePerPerson minGuests images menuItems additionalInfo isActive manager createdAt updatedAt';

const SORT_OPTIONS: Record<string, Record<string, 1 | -1>> = {
  default: { createdAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { pricePerPerson: 1 },
  price_desc: { pricePerPerson: -1 },
  'price-asc': { pricePerPerson: 1 },
  'price-desc': { pricePerPerson: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

function parsePriceFilter(value: string | undefined, label: string) {
  if (value === undefined || value.trim() === '') return null;

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError(400, `${label} must be a valid non-negative number`);
  }

  return parsed;
}

export const getPackages = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 9 });
  const search = (getQueryString(req.query.search) ?? '').trim().slice(0, 100);
  const category = (getQueryString(req.query.category) ?? '').trim().slice(0, 60);
  const minPrice = parsePriceFilter(getQueryString(req.query.minPrice), 'minPrice');
  const maxPrice = parsePriceFilter(getQueryString(req.query.maxPrice), 'maxPrice');
  const sortKey = (getQueryString(req.query.sort) ?? 'default').trim();
  const includeInactive = getQueryString(req.query.includeInactive) === 'true';
  const mine = getQueryString(req.query.mine) === 'true';

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new AppError(400, 'minPrice cannot be greater than maxPrice');
  }

  const sort = SORT_OPTIONS[sortKey];

  if (!sort) {
    throw new AppError(
      400,
      `Invalid sort option. Allowed values: ${Object.keys(SORT_OPTIONS).join(', ')}`,
    );
  }

  const filter: Record<string, unknown> = {};

  if (includeInactive || mine) {
    if (!req.user) {
      throw new AppError(401, 'Authentication required to view inactive packages');
    }

    const role = normalizeRole(req.user.role);

    if (role === 'ADMIN') {
      if (mine) filter.manager = new mongoose.Types.ObjectId(req.user.id);
    } else if (role === 'MANAGER') {
      filter.manager = new mongoose.Types.ObjectId(req.user.id);
    } else {
      throw new AppError(403, 'Only managers and admins can view inactive packages');
    }
  } else {
    filter.isActive = true;
  }

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  }

  if (minPrice !== null || maxPrice !== null) {
    const priceFilter: Record<string, number> = {};
    if (minPrice !== null) priceFilter.$gte = minPrice;
    if (maxPrice !== null) priceFilter.$lte = maxPrice;
    filter.pricePerPerson = priceFilter;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [packages, total] = await Promise.all([
    Package.find(filter).select(PACKAGE_FIELDS).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Package.countDocuments(filter),
  ]);

  return sendSuccess(res, packages, {
    pagination: buildPagination(page, limit, total),
  });
});

export const getPackageById = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Package not found');
  }

  const packageId = new mongoose.Types.ObjectId(id);

  const [existingPackage, reviewRows] = await Promise.all([
    Package.findById(packageId).select(PACKAGE_FIELDS).lean(),
    Review.aggregate([
      { $match: { packageId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  if (!existingPackage) {
    throw new AppError(404, 'Package not found');
  }

  if (!existingPackage.isActive) {
    const role = req.user ? normalizeRole(req.user.role) : null;
    const isOwner = req.user && String(existingPackage.manager) === req.user.id;

    if (role !== 'ADMIN' && !isOwner) {
      throw new AppError(404, 'Package not found');
    }
  }

  const manager = existingPackage.manager
    ? await User.findById(existingPackage.manager).select('name email phone').lean()
    : null;
  const reviewSummary = reviewRows[0];

  const packageData = {
    ...existingPackage,
    manager: manager ?? null,
    rating: reviewSummary ? Math.round(reviewSummary.averageRating * 10) / 10 : 0,
    reviewCount: reviewSummary?.reviewCount ?? 0,
  };

  return sendSuccess(res, packageData);
});

export const createPackage = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const role = normalizeRole(user.role);
  const data = validate(createPackageSchema, req.body);
  const { manager: managerInput, ...packageData } = data;

  let managerId = new mongoose.Types.ObjectId(user.id);

  if (managerInput) {
    if (role !== 'ADMIN') {
      throw new AppError(403, 'Only admins can assign a package manager');
    }

    const manager = await User.findById(managerInput).select('_id').lean();

    if (!manager) {
      throw new AppError(400, 'Assigned manager not found');
    }

    managerId = new mongoose.Types.ObjectId(managerInput);
  }

  const newPackage = await Package.create({
    ...packageData,
    manager: managerId,
  });

  return sendSuccess(res, newPackage, {
    statusCode: 201,
    message: 'Package created successfully',
  });
});

export const updatePackage = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Package not found');
  }

  const existingPackage = await Package.findById(id);

  if (!existingPackage) {
    throw new AppError(404, 'Package not found');
  }

  const role = normalizeRole(user.role);
  const isOwner = String(existingPackage.manager) === user.id;

  if (role !== 'ADMIN' && !(role === 'MANAGER' && isOwner)) {
    throw new AppError(403, 'You do not have permission to update this package');
  }

  const data = validate(updatePackageSchema, req.body);
  const { manager: managerInput, ...updateData } = data;

  if (managerInput) {
    if (role !== 'ADMIN') {
      throw new AppError(403, 'Only admins can change the package manager');
    }

    const manager = await User.findById(managerInput).select('_id').lean();

    if (!manager) {
      throw new AppError(400, 'Assigned manager not found');
    }

    existingPackage.manager = new mongoose.Types.ObjectId(managerInput);
  }

  Object.assign(existingPackage, updateData);
  await existingPackage.save();

  return sendSuccess(res, existingPackage, {
    message: 'Package updated successfully',
  });
});

export const deletePackage = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Package not found');
  }

  const existingPackage = await Package.findById(id);

  if (!existingPackage) {
    throw new AppError(404, 'Package not found');
  }

  const role = normalizeRole(user.role);
  const isOwner = String(existingPackage.manager) === user.id;

  if (role !== 'ADMIN' && !(role === 'MANAGER' && isOwner)) {
    throw new AppError(403, 'You do not have permission to delete this package');
  }

  const hasBookings = await Booking.exists({ packageId: existingPackage._id });

  if (hasBookings) {
    existingPackage.isActive = false;
    await existingPackage.save();

    return sendSuccess(res, existingPackage, {
      message: 'Package has related bookings, so it was archived (unpublished) instead of deleted',
    });
  }

  await Promise.all([
    Review.deleteMany({ packageId: existingPackage._id }),
    existingPackage.deleteOne(),
  ]);

  return sendSuccess(
    res,
    { _id: existingPackage._id },
    { message: 'Package deleted successfully' },
  );
});
