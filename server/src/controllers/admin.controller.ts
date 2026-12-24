import { Request, Response } from 'express';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Package from '../models/package.model.js';
import Booking, { BOOKING_STATUSES, isAwaitingPayment } from '../models/booking.model.js';
import Payment from '../models/payment.model.js';
import Review from '../models/review.model.js';
import ContactMessage from '../models/contactMessage.model.js';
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
import { updateUserRoleSchema, updateUserStatusSchema } from '../validators/admin.validator.js';

const USER_PUBLIC_FIELDS =
  '_id name email role phone address image emailVerified isActive createdAt updatedAt';

function serializeUser(user: Record<string, unknown>) {
  return {
    ...user,
    id: String(user._id),
  };
}

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const search = (getQueryString(req.query.search) ?? '').trim().slice(0, 100);
  const roleQuery = (getQueryString(req.query.role) ?? '').trim();

  const filter: Record<string, unknown> = {};

  if (roleQuery) {
    const normalizedRole = normalizeRole(roleQuery);
    filter.role =
      normalizedRole === 'MANAGER'
        ? { $in: ['MANAGER', 'CATERING_MANAGER'] }
        : normalizedRole;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(USER_PUBLIC_FIELDS)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    users.map((user) => serializeUser(user as unknown as Record<string, unknown>)),
    { pagination: buildPagination(page, limit, total) },
  );
});

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'User not found');
  }

  const user = await User.findById(id).select(USER_PUBLIC_FIELDS).lean();

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const userId = new mongoose.Types.ObjectId(id);

  const role = normalizeRole(user.role);
  const [bookingCount, paidAggregation, packages, bookingsByStatus] = await Promise.all([
    role === 'MANAGER'
      ? Booking.countDocuments({ managerId: userId })
      : Booking.countDocuments({ customerId: userId }),
    Payment.aggregate([
      {
        $match:
          role === 'MANAGER'
            ? { managerId: userId, status: 'Paid' }
            : { customerId: userId, status: 'Paid' },
      },
      { $group: { _id: null, totalPaid: { $sum: '$amount' }, paymentCount: { $sum: 1 } } },
    ]),
    role === 'MANAGER'
      ? Package.find({ manager: userId })
          .select('_id name category pricePerPerson isActive createdAt')
          .sort({ createdAt: -1 })
          .lean()
      : Promise.resolve([]),
    role === 'MANAGER'
      ? Booking.aggregate([
          { $match: { managerId: userId } },
          { $group: { _id: '$bookingStatus', count: { $sum: 1 } } },
        ])
      : Promise.resolve([]),
  ]);

  const paid = paidAggregation[0];
  const managedPackages = packages as Array<Record<string, unknown>>;
  const bookingStatuses = Object.fromEntries(
    (bookingsByStatus as Array<{ _id: string; count: number }>).map((row) => [
      row._id,
      row.count,
    ]),
  );

  return sendSuccess(res, {
    ...serializeUser(user as unknown as Record<string, unknown>),
    stats: {
      bookingsAsCustomer: bookingCount,
      successfulPayments: paid?.paymentCount ?? 0,
      totalPaid: paid?.totalPaid ?? 0,
      ...(role === 'MANAGER'
        ? {
            managedBookings: bookingCount,
            managedPackages: managedPackages.length,
            activePackages: managedPackages.filter((item) => item.isActive).length,
            bookingsByStatus: bookingStatuses,
          }
        : {}),
    },
    ...(role === 'MANAGER'
      ? {
          packages: managedPackages.map((item) => ({
            id: String(item._id),
            name: item.name,
            category: item.category,
            pricePerPerson: item.pricePerPerson,
            isActive: item.isActive,
            createdAt: item.createdAt,
          })),
        }
      : {}),
  });
});

export const updateUserStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'User not found');
  }

  if (req.user && String(req.user.id) === id) {
    throw new AppError(400, 'You cannot deactivate or activate your own account');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError(404, 'User not found');
  }

  const { isActive } = validate(updateUserStatusSchema, req.body);
  user.isActive = isActive;
  await user.save();

  const safeUser = await User.findById(user._id).select(USER_PUBLIC_FIELDS).lean();

  return sendSuccess(
    res,
    serializeUser(safeUser as unknown as Record<string, unknown>),
    {
      message: isActive
        ? 'User account activated successfully'
        : 'User account deactivated successfully',
    },
  );
});

export const listManagerApplications = asyncHandler(async (_req: Request, res: Response) => {
  const users = await User.find({
    'managerApplication.status': { $in: ['Pending', 'Approved', 'Rejected'] },
  })
    .select('_id name email phone address role isActive managerApplication createdAt')
    .sort({ 'managerApplication.submittedAt': -1 })
    .lean();

  return sendSuccess(
    res,
    users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      application: user.managerApplication,
    })),
  );
});

export const reviewManagerApplication = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');
  if (!isValidObjectId(id)) throw new AppError(404, 'Application not found');

  const action = getQueryString(req.query.action);
  if (action !== 'approve' && action !== 'reject') {
    throw new AppError(400, 'Action must be approve or reject');
  }

  const user = await User.findById(id);
  if (!user || !user.managerApplication) {
    throw new AppError(404, 'Manager application not found');
  }
  if (user.managerApplication.status !== 'Pending') {
    throw new AppError(409, 'This manager application has already been reviewed');
  }

  if (action === 'approve') {
    user.role = 'CATERING_MANAGER';
    user.phone = user.managerApplication.phone || user.phone;
    user.address = user.managerApplication.address || user.address;
    user.managerApplication.status = 'Approved';
  } else {
    user.managerApplication.status = 'Rejected';
  }
  user.managerApplication.reviewedAt = new Date();
  await user.save();

  return sendSuccess(res, serializeUser(
    (await User.findById(user._id).select(USER_PUBLIC_FIELDS).lean()) as unknown as Record<string, unknown>,
  ), {
    message: action === 'approve'
      ? 'Manager application approved'
      : 'Manager application rejected',
  });
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'User not found');
  }

  const { role } = validate(updateUserRoleSchema, req.body);
  const user = await User.findById(id);

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  if (String(user._id) === req.user!.id) {
    throw new AppError(400, 'You cannot change your own role');
  }

  const currentRole = normalizeRole(user.role);

  if (currentRole === 'ADMIN' && role !== 'ADMIN') {
    const adminCount = await User.countDocuments({ role: 'ADMIN' });

    if (adminCount <= 1) {
      throw new AppError(400, 'Cannot demote the last admin user');
    }
  }

  if (currentRole !== role) {
    user.role = role;
    await user.save();
  }

  const safeUser = await User.findById(user._id).select(USER_PUBLIC_FIELDS).lean();

  return sendSuccess(
    res,
    serializeUser(safeUser as unknown as Record<string, unknown>),
    { message: 'User role updated successfully' },
  );
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'User not found');
  }

  const user = await User.findById(id).select('_id role');

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  if (String(user._id) === req.user!.id) {
    throw new AppError(400, 'You cannot delete your own account');
  }

  if (normalizeRole(user.role) === 'ADMIN') {
    const adminCount = await User.countDocuments({ role: 'ADMIN' });

    if (adminCount <= 1) {
      throw new AppError(400, 'Cannot delete the last admin user');
    }
  }

  const userId = new mongoose.Types.ObjectId(id);

  const [hasBookings, hasPayments, hasPackages] = await Promise.all([
    Booking.exists({ $or: [{ customerId: userId }, { managerId: userId }] }),
    Payment.exists({ $or: [{ customerId: userId }, { managerId: userId }] }),
    Package.exists({ manager: userId }),
  ]);

  if (hasBookings || hasPayments || hasPackages) {
    throw new AppError(
      409,
      'Cannot delete a user who has existing bookings, payments, or packages',
    );
  }

  const db = mongoose.connection.db;

  if (!db) {
    throw new AppError(500, 'Database connection is not ready');
  }

  await Promise.all([
    Review.deleteMany({ userId }),
    db.collection('session').deleteMany({ userId: { $in: [id, userId] } }),
    db.collection('account').deleteMany({ userId: { $in: [id, userId] } }),
    user.deleteOne(),
  ]);

  return sendSuccess(res, { _id: id }, { message: 'User deleted successfully' });
});

export const getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const [
    usersByRole,
    packageSummaryRows,
    bookingsByStatus,
    paymentSummaryRows,
    reviewSummary,
    contactsByStatus,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Package.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
        },
      },
    ]),
    Booking.aggregate([{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: { $in: ['Paid', 'Pending'] } } },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Review.aggregate([
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
        },
      },
    ]),
    ContactMessage.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const roleCounts = { CUSTOMER: 0, MANAGER: 0, CATERING_MANAGER: 0, ADMIN: 0 };

  for (const row of usersByRole) {
    const role = normalizeRole(row._id);
    roleCounts[role] += row.count;
  }

  const bookingCounts: Record<string, number> = {};
  for (const status of BOOKING_STATUSES) bookingCounts[status] = 0;
  for (const row of bookingsByStatus) bookingCounts[row._id] = row.count;

  const contactCounts: Record<string, number> = {};
  for (const row of contactsByStatus) contactCounts[row._id] = row.count;

  const packageSummary = packageSummaryRows[0];
  const totalPackages = packageSummary?.total ?? 0;
  const activePackages = packageSummary?.active ?? 0;
  const paid = paymentSummaryRows.find((row) => row._id === 'Paid');
  const pending = paymentSummaryRows.find((row) => row._id === 'Pending');
  const reviews = reviewSummary[0];

  return sendSuccess(res, {
    users: {
      total: roleCounts.CUSTOMER + roleCounts.MANAGER + roleCounts.ADMIN,
      customers: roleCounts.CUSTOMER,
      managers: roleCounts.MANAGER,
      admins: roleCounts.ADMIN,
    },
    packages: {
      total: totalPackages,
      active: activePackages,
      inactive: Math.max(0, totalPackages - activePackages),
    },
    bookings: {
      total: Object.values(bookingCounts).reduce((sum, value) => sum + value, 0),
      pending: bookingCounts.Pending ?? 0,
      confirmed: bookingCounts.Confirmed ?? 0,
      completed: bookingCounts.Completed ?? 0,
      rejected: bookingCounts.Rejected ?? 0,
      cancelled: bookingCounts.Cancelled ?? 0,
    },
    payments: {
      totalRevenue: paid?.totalAmount ?? 0,
      paidTransactions: paid?.count ?? 0,
      pendingAmount: pending?.totalAmount ?? 0,
      pendingTransactions: pending?.count ?? 0,
    },
    reviews: {
      total: reviews?.totalReviews ?? 0,
      averageRating: reviews ? Math.round(reviews.averageRating * 10) / 10 : 0,
    },
    contactMessages: {
      total: Object.values(contactCounts).reduce((sum, value) => sum + value, 0),
      new: contactCounts.New ?? 0,
      read: contactCounts.Read ?? 0,
      replied: contactCounts.Replied ?? 0,
      archived: contactCounts.Archived ?? 0,
    },
  });
});

export const getRevenue = asyncHandler(async (_req: Request, res: Response) => {
  const [aggregation] = await Payment.aggregate([
    { $match: { status: 'Paid' } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: '$amount' },
              totalTransactions: { $sum: 1 },
            },
          },
        ],
        monthly: [
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: { $ifNull: ['$paidAt', '$createdAt'] },
                },
              },
              revenue: { $sum: '$amount' },
              transactions: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        byMethod: [
          {
            $group: {
              _id: '$paymentMethod',
              revenue: { $sum: '$amount' },
              transactions: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
        ],
      },
    },
  ]);

  const total = aggregation?.totals?.[0];
  const monthly = (aggregation?.monthly ?? []) as Array<{
    _id: string;
    revenue: number;
    transactions: number;
  }>;
  const byMethod = (aggregation?.byMethod ?? []) as Array<{
    _id: string;
    revenue: number;
    transactions: number;
  }>;

  return sendSuccess(res, {
    totalRevenue: total?.totalRevenue ?? 0,
    totalPaidTransactions: total?.totalTransactions ?? 0,
    monthly: monthly.map((row) => ({
      month: row._id,
      revenue: row.revenue,
      transactions: row.transactions,
    })),
    byMethod: byMethod.map((row) => ({
      paymentMethod: row._id,
      revenue: row.revenue,
      transactions: row.transactions,
    })),
  });
});

export const getRecentBookings = asyncHandler(async (req: Request, res: Response) => {
  const rawLimit = getQueryString(req.query.limit);
  const parsedLimit = rawLimit === undefined ? 5 : Number(rawLimit);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 5;

  const bookings = await Booking.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('customerId', 'name email phone')
    .populate('managerId', 'name email phone')
    .populate('packageId', 'name category pricePerPerson images')
    .lean();

  return sendSuccess(
    res,
    bookings.map((booking) => ({
      ...booking,
      awaitingPayment: isAwaitingPayment(booking),
    })),
    { extra: { limit } },
  );
});
