import { Request, Response } from 'express';
import mongoose from 'mongoose';
import ContactMessage, {
  CONTACT_MESSAGE_STATUSES,
  type ContactMessageStatus,
} from '../models/contactMessage.model.js';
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
import {
  createContactMessageSchema,
  updateContactMessageSchema,
} from '../validators/contact.validator.js';

export const createContactMessage = asyncHandler(async (req: Request, res: Response) => {
  const data = validate(createContactMessageSchema, req.body);

  const contactMessage = await ContactMessage.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    subject: data.subject,
    message: data.message,
    ...(req.user ? { userId: new mongoose.Types.ObjectId(req.user.id) } : {}),
  });

  return sendSuccess(res, contactMessage, {
    statusCode: 201,
    message: 'Message sent successfully',
  });
});

export const getContactMessages = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query, { page: 1, limit: 10 });
  const status = (getQueryString(req.query.status) ?? '').trim();
  const search = (getQueryString(req.query.search) ?? '').trim().slice(0, 100);

  if (status && !CONTACT_MESSAGE_STATUSES.includes(status as ContactMessageStatus)) {
    throw new AppError(
      400,
      `Status must be one of: ${CONTACT_MESSAGE_STATUSES.join(', ')}`,
    );
  }

  const filter: Record<string, unknown> = {};

  if (status) filter.status = status;

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { subject: regex }, { message: regex }];
  }

  const [messages, total] = await Promise.all([
    ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ContactMessage.countDocuments(filter),
  ]);

  return sendSuccess(res, messages, {
    pagination: buildPagination(page, limit, total),
  });
});

export const getContactMessageById = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Contact message not found');
  }

  const message = await ContactMessage.findById(id);

  if (!message) {
    throw new AppError(404, 'Contact message not found');
  }

  return sendSuccess(res, message);
});

export const updateContactMessage = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Contact message not found');
  }

  const data = validate(updateContactMessageSchema, req.body);
  const message = await ContactMessage.findById(id);

  if (!message) {
    throw new AppError(404, 'Contact message not found');
  }

  if (data.status !== undefined) message.status = data.status as ContactMessageStatus;

  await message.save();

  return sendSuccess(res, message, { message: 'Contact message updated successfully' });
});

export const deleteContactMessage = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Contact message not found');
  }

  const message = await ContactMessage.findById(id);

  if (!message) {
    throw new AppError(404, 'Contact message not found');
  }

  await message.deleteOne();

  return sendSuccess(
    res,
    { _id: message._id },
    { message: 'Contact message deleted successfully' },
  );
});
