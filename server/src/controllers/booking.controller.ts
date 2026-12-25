import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Booking, {
  BOOKING_STATUSES,
  PAYABLE_BOOKING_STATUSES,
  isAwaitingPayment,
  type BookingStatus,
} from '../models/booking.model.js';
import Package from '../models/package.model.js';
import Payment from '../models/payment.model.js';
import User from '../models/user.model.js';
import {
  AppError,
  asyncHandler,
  buildPagination,
  getParam,
  getQueryString,
  isValidObjectId,
  parsePagination,
  sendSuccess,
  validate,
} from '../utils/http.js';
import { calculateBookingTotal } from '../utils/pricing.js';
import { generateQuotationPdf } from '../utils/quotationPdf.js';
import {
  notifyBookingSubmitted,
  notifyQuotationReceived,
} from '../services/email.service.js';
import { normalizeRole } from '../utils/roles.js';
import {
  createBookingSchema,
  updateBookingSchema,
  updateBookingStatusSchema,
  reviewBookingSchema,
} from '../validators/booking.validator.js';

const BOOKING_POPULATE = [
  {
    path: 'packageId',
    select: 'name description category pricePerPerson minGuests images isActive',
  },
  { path: 'customerId', select: 'name email phone' },
  { path: 'managerId', select: 'name email phone businessName' },
];

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['Completed', 'Cancelled'],
  Completed: [],
  Rejected: [],
  Cancelled: [],
};

function refId(value: unknown): string {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
}

function serializeBooking<T extends Record<string, unknown>>(booking: T) {
  return {
    ...booking,
    awaitingPayment: isAwaitingPayment(
      booking as { bookingStatus?: string | null; paymentStatus?: string | null },
    ),
  };
}

function applyAwaitingPaymentFilter(filter: Record<string, unknown>, value: unknown) {
  const raw = (getQueryString(value) ?? '').trim().toLowerCase();
  if (!raw) return;

  const awaiting = ['true', '1', 'yes'].includes(raw)
    ? true
    : ['false', '0', 'no'].includes(raw)
      ? false
      : undefined;

  if (awaiting === undefined) {
    throw new AppError(400, 'awaitingPayment must be true or false');
  }

  const existingAnd = Array.isArray(filter.$and) ? (filter.$and as unknown[]) : [];

  filter.$and = [
    ...existingAnd,
    ...(awaiting
      ? [
          { bookingStatus: { $in: PAYABLE_BOOKING_STATUSES } },
          { paymentStatus: { $nin: ['Paid', 'Refunded'] } },
        ]
      : [
          {
            $or: [
              { bookingStatus: { $nin: PAYABLE_BOOKING_STATUSES } },
              { paymentStatus: { $in: ['Paid', 'Refunded'] } },
            ],
          },
        ]),
  ];
}

function canManageBooking(booking: { managerId: unknown }, user: { id: string; role: string }) {
  const role = normalizeRole(user.role);

  if (role === 'ADMIN') return true;
  if (role === 'MANAGER') return refId(booking.managerId) === user.id;

  return false;
}

async function applyStatusTransition(
  booking: InstanceType<typeof Booking>,
  nextStatus: BookingStatus,
) {
  const currentStatus = booking.bookingStatus;

  if (nextStatus === currentStatus) return;

  if (!ALLOWED_TRANSITIONS[currentStatus].includes(nextStatus)) {
    throw new AppError(400, `Cannot change booking status from ${currentStatus} to ${nextStatus}`);
  }

  booking.bookingStatus = nextStatus;
  await booking.save();
}

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const data = validate(createBookingSchema, req.body);

  const existingPendingBooking = await Booking.findOne({
    customerId: new mongoose.Types.ObjectId(user.id),
    packageId: new mongoose.Types.ObjectId(data.packageId),
    bookingStatus: 'Pending',
  })
    .select('_id')
    .lean();

  if (existingPendingBooking) {
    throw new AppError(
      409,
      'You already have a pending booking for this package. Please wait until the manager confirms it before booking this package again.',
    );
  }

  const cateringPackage = await Package.findOne({
    _id: data.packageId,
    isActive: true,
  });

  if (!cateringPackage) {
    throw new AppError(404, 'Package not found or is not available for booking');
  }

  if (data.guestCount < cateringPackage.minGuests) {
    throw new AppError(
      400,
      `Minimum ${cateringPackage.minGuests} guests are required for this package`,
    );
  }

  const totalAmount = calculateBookingTotal(cateringPackage.pricePerPerson, data.guestCount);

  const booking = await Booking.create({
    customerId: new mongoose.Types.ObjectId(user.id),
    managerId: cateringPackage.manager,
    packageId: cateringPackage._id,
    packageSnapshot: {
      name: cateringPackage.name,
      description: cateringPackage.description,
      category: cateringPackage.category,
      pricePerPerson: cateringPackage.pricePerPerson,
      minGuests: cateringPackage.minGuests,
      images: cateringPackage.images ?? [],
    },
    eventType: data.eventType,
    eventDate: data.eventDate,
    eventLocation: data.eventLocation,
    guestCount: data.guestCount,
    specialRequirements: data.specialRequirements,
    pricePerPerson: cateringPackage.pricePerPerson,
    totalAmount,
    bookingStatus: 'Pending',
    paymentStatus: 'Pending',
  });

  await booking.populate(BOOKING_POPULATE);

  const submittedCustomer =
    booking.customerId && typeof booking.customerId === 'object'
      ? (booking.customerId as unknown as { name?: string; email?: string })
      : null;
  const submittedManager =
    booking.managerId && typeof booking.managerId === 'object'
      ? (booking.managerId as unknown as { name?: string; email?: string; businessName?: string })
      : null;

  void notifyBookingSubmitted({
    bookingId: String(booking._id),
    packageName: cateringPackage.name,
    eventType: booking.eventType,
    eventDate: booking.eventDate,
    eventLocation: booking.eventLocation,
    guestCount: booking.guestCount,
    pricePerPerson: booking.pricePerPerson,
    totalAmount: booking.totalAmount,
    specialRequirements: booking.specialRequirements,
    customer: submittedCustomer,
    manager: submittedManager,
  });

  return sendSuccess(res, booking, {
    statusCode: 201,
    message: 'Booking created successfully',
  });
});

export const getMyBookings = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();

  if (status && !BOOKING_STATUSES.includes(status as BookingStatus)) {
    throw new AppError(400, `Status must be one of: ${BOOKING_STATUSES.join(', ')}`);
  }

  const filter: Record<string, unknown> = {
    customerId: new mongoose.Types.ObjectId(user.id),
  };

  if (status) filter.bookingStatus = status;
  applyAwaitingPaymentFilter(filter, req.query.awaitingPayment);

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(BOOKING_POPULATE)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    bookings.map((booking) => serializeBooking(booking as unknown as Record<string, unknown>)),
    {
      pagination: buildPagination(page, limit, total),
    },
  );
});

export const getManagerBookings = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const role = normalizeRole(user.role);
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();
  const managerIdQuery = getQueryString(req.query.managerId);
  const search = (getQueryString(req.query.search) ?? '').trim().slice(0, 100);
  const paymentStatus = (getQueryString(req.query.paymentStatus) ?? '').trim();
  const eventDate = (getQueryString(req.query.eventDate) ?? '').trim();

  if (status && !BOOKING_STATUSES.includes(status as BookingStatus)) {
    throw new AppError(400, `Status must be one of: ${BOOKING_STATUSES.join(', ')}`);
  }

  const filter: Record<string, unknown> = {};

  if (role === 'ADMIN') {
    if (managerIdQuery) {
      if (!isValidObjectId(managerIdQuery)) {
        throw new AppError(400, 'Invalid managerId');
      }
      filter.managerId = new mongoose.Types.ObjectId(managerIdQuery);
    }
  } else {
    filter.managerId = new mongoose.Types.ObjectId(user.id);
  }

  if (status) filter.bookingStatus = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  applyAwaitingPaymentFilter(filter, req.query.awaitingPayment);

  if (eventDate) {
    const start = new Date(`${eventDate}T00:00:00.000Z`);
    const end = new Date(`${eventDate}T23:59:59.999Z`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      filter.eventDate = { $gte: start, $lte: end };
    }
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingCustomers = await User.find({
      name: { $regex: escaped, $options: 'i' },
    })
      .select('_id')
      .lean();
    filter.customerId = {
      $in: matchingCustomers.map((user) => new mongoose.Types.ObjectId(String(user._id))),
    };
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(BOOKING_POPULATE)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    bookings.map((booking) => serializeBooking(booking as unknown as Record<string, unknown>)),
    {
      pagination: buildPagination(page, limit, total),
    },
  );
});

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(booking.customerId) === user.id;
  const isManager = canManageBooking(booking, user);

  if (role !== 'ADMIN' && !isCustomer && !isManager) {
    throw new AppError(403, 'You do not have access to this booking');
  }

  await booking.populate(BOOKING_POPULATE);

  return sendSuccess(res, booking);
});

export const updateBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(booking.customerId) === user.id;

  if (role !== 'ADMIN' && !isCustomer) {
    throw new AppError(403, 'You can only update your own bookings');
  }

  if (booking.bookingStatus !== 'Pending') {
    throw new AppError(400, 'Only pending bookings can be modified');
  }

  const data = validate(updateBookingSchema, req.body);

  if (data.guestCount !== undefined && data.guestCount < booking.packageSnapshot.minGuests) {
    throw new AppError(
      400,
      `Minimum ${booking.packageSnapshot.minGuests} guests are required for this package`,
    );
  }

  if (data.eventType !== undefined) booking.eventType = data.eventType;
  if (data.eventDate !== undefined) booking.eventDate = data.eventDate;
  if (data.eventLocation !== undefined) booking.eventLocation = data.eventLocation;
  if (data.specialRequirements !== undefined)
    booking.specialRequirements = data.specialRequirements;

  if (data.guestCount !== undefined) {
    booking.guestCount = data.guestCount;
    booking.totalAmount = calculateBookingTotal(booking.pricePerPerson, data.guestCount);
  }

  await booking.save();
  await booking.populate(BOOKING_POPULATE);

  return sendSuccess(res, booking, { message: 'Booking updated successfully' });
});

export const updateBookingStatus = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (!canManageBooking(booking, user)) {
    throw new AppError(403, 'You do not have permission to update this booking');
  }

  const previousStatus = booking.bookingStatus;
  const { bookingStatus } = validate(updateBookingStatusSchema, req.body);
  await applyStatusTransition(booking, bookingStatus as BookingStatus);
  await booking.populate(BOOKING_POPULATE);

  if (previousStatus !== 'Confirmed' && booking.bookingStatus === 'Confirmed') {
    const quotationCustomer =
      booking.customerId && typeof booking.customerId === 'object'
        ? (booking.customerId as unknown as { name?: string; email?: string })
        : null;
    const quotationManager =
      booking.managerId && typeof booking.managerId === 'object'
        ? (booking.managerId as unknown as { name?: string; email?: string; businessName?: string })
        : null;

    void notifyQuotationReceived({
      bookingId: String(booking._id),
      packageName: booking.packageSnapshot?.name || 'Catering Package',
      eventType: booking.eventType,
      eventDate: booking.eventDate,
      eventLocation: booking.eventLocation,
      guestCount: booking.guestCount,
      pricePerPerson: booking.pricePerPerson,
      totalAmount: booking.totalAmount,
      customer: quotationCustomer,
      manager: quotationManager,
    });
  }

  return sendSuccess(res, booking, { message: 'Booking status updated successfully' });
});

export const reviewBookingActivity = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const data = validate(reviewBookingSchema, req.body);
  booking.isSuspicious = data.isSuspicious;
  booking.adminNotes = data.adminNotes;
  await booking.save();
  await booking.populate(BOOKING_POPULATE);

  return sendSuccess(res, booking, {
    message: data.isSuspicious
      ? 'Booking marked for fraudulent activity review'
      : 'Booking fraud/suspicious flag cleared',
  });
});

export const acceptBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (!canManageBooking(booking, user)) {
    throw new AppError(403, 'You do not have permission to accept this booking');
  }

  const previousStatus = booking.bookingStatus;
  await applyStatusTransition(booking, 'Confirmed');
  await booking.populate(BOOKING_POPULATE);

  if (previousStatus !== 'Confirmed') {
    const quotationCustomer =
      booking.customerId && typeof booking.customerId === 'object'
        ? (booking.customerId as unknown as { name?: string; email?: string })
        : null;
    const quotationManager =
      booking.managerId && typeof booking.managerId === 'object'
        ? (booking.managerId as unknown as { name?: string; email?: string; businessName?: string })
        : null;

    void notifyQuotationReceived({
      bookingId: String(booking._id),
      packageName: booking.packageSnapshot?.name || 'Catering Package',
      eventType: booking.eventType,
      eventDate: booking.eventDate,
      eventLocation: booking.eventLocation,
      guestCount: booking.guestCount,
      pricePerPerson: booking.pricePerPerson,
      totalAmount: booking.totalAmount,
      customer: quotationCustomer,
      manager: quotationManager,
    });
  }

  return sendSuccess(res, booking, { message: 'Booking accepted successfully' });
});

export const rejectBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (!canManageBooking(booking, user)) {
    throw new AppError(403, 'You do not have permission to reject this booking');
  }

  await applyStatusTransition(booking, 'Rejected');
  await booking.populate(BOOKING_POPULATE);

  return sendSuccess(res, booking, { message: 'Booking rejected successfully' });
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(booking.customerId) === user.id;
  const isManager = canManageBooking(booking, user);

  if (role !== 'ADMIN' && !isCustomer && !isManager) {
    throw new AppError(403, 'You do not have permission to cancel this booking');
  }

  if (!['Pending', 'Confirmed'].includes(booking.bookingStatus)) {
    throw new AppError(400, `Bookings with status ${booking.bookingStatus} cannot be cancelled`);
  }

  if (booking.paymentStatus === 'Paid') {
    throw new AppError(400, 'Paid bookings cannot be cancelled');
  }

  await applyStatusTransition(booking, 'Cancelled');
  await booking.populate(BOOKING_POPULATE);

  return sendSuccess(res, booking, { message: 'Booking cancelled successfully' });
});

export const deleteBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(booking.customerId) === user.id;

  if (role !== 'ADMIN' && !isCustomer) {
    throw new AppError(403, 'You can only delete your own bookings');
  }

  if (booking.paymentStatus === 'Paid') {
    throw new AppError(409, 'Paid bookings cannot be deleted');
  }

  if (booking.paymentStatus === 'Refunded') {
    throw new AppError(409, 'Refunded bookings cannot be deleted');
  }

  const settledPayment = await Payment.exists({
    bookingId: booking._id,
    status: { $in: ['Paid', 'Refunded'] },
  });

  if (settledPayment) {
    throw new AppError(409, 'Bookings with paid or refunded payments cannot be deleted');
  }

  if (role !== 'ADMIN' && !['Pending', 'Rejected', 'Cancelled'].includes(booking.bookingStatus)) {
    throw new AppError(
      400,
      'Only pending, rejected, or cancelled bookings can be deleted by customers',
    );
  }

  await Promise.all([
    Payment.deleteMany({
      bookingId: booking._id,
      status: { $nin: ['Paid', 'Refunded'] },
    }),
    booking.deleteOne(),
  ]);

  return sendSuccess(res, { _id: booking._id }, { message: 'Booking deleted successfully' });
});

const APPROVED_QUOTATION_STATUSES = new Set<string>([
  'Confirmed',
  'Preparation',
  'In Progress',
  'Completed',
]);

export const downloadBookingQuotation = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Booking not found');
  }

  const booking = await Booking.findById(id)
    .populate([
      {
        path: 'packageId',
        select: 'name description category pricePerPerson minGuests menuItems',
      },
      { path: 'customerId', select: 'name email phone' },
      { path: 'managerId', select: 'name email phone businessName' },
    ])
    .lean();

  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  const role = normalizeRole(user.role);
  const isCustomer = refId(booking.customerId) === user.id;
  const isManager = canManageBooking(booking, user);

  if (role !== 'ADMIN' && !isCustomer && !isManager) {
    throw new AppError(403, 'You do not have permission to download this quotation');
  }

  if (!APPROVED_QUOTATION_STATUSES.has(booking.bookingStatus)) {
    throw new AppError(
      400,
      'Quotation PDF is only available after the booking has been approved (Confirmed or later).',
    );
  }

  const settledPayment = await Payment.findOne({
    bookingId: booking._id,
    status: { $in: ['Paid', 'Refunded'] },
  })
    .sort({ createdAt: -1 })
    .select('transactionId')
    .lean();

  const populatedPackage =
    booking.packageId && typeof booking.packageId === 'object'
      ? (booking.packageId as unknown as {
          name?: string;
          description?: string;
          category?: string;
          menuItems?: unknown[];
        })
      : null;

  const populatedCustomer =
    booking.customerId && typeof booking.customerId === 'object'
      ? (booking.customerId as unknown as { name?: string; email?: string; phone?: string })
      : null;

  const populatedManager =
    booking.managerId && typeof booking.managerId === 'object'
      ? (booking.managerId as unknown as {
          name?: string;
          email?: string;
          phone?: string;
          businessName?: string;
        })
      : null;

  const pdfBuffer = generateQuotationPdf({
    bookingId: String(booking._id),
    issueDate: new Date(),
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    transactionId: settledPayment?.transactionId,
    eventType: booking.eventType,
    eventDate: new Date(booking.eventDate),
    eventLocation: booking.eventLocation,
    guestCount: booking.guestCount,
    specialRequirements: booking.specialRequirements,
    packageName: booking.packageSnapshot?.name || populatedPackage?.name || 'Catering Package',
    packageCategory: booking.packageSnapshot?.category || populatedPackage?.category,
    packageDescription: booking.packageSnapshot?.description || populatedPackage?.description,
    pricePerPerson: booking.pricePerPerson,
    totalAmount: booking.totalAmount,
    menuItems: (populatedPackage?.menuItems ?? []) as Array<
      string | { name?: string; description?: string; foodCategory?: string }
    >,
    customer: populatedCustomer,
    manager: populatedManager,
  });

  const shortId = String(booking._id).slice(-8).toLowerCase();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="caterpro-quotation-${shortId}.pdf"`);
  res.setHeader('Content-Length', String(pdfBuffer.length));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  return res.status(200).send(pdfBuffer);
});
