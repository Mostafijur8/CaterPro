import { Request, Response } from 'express';
import { z } from 'zod';
import User from '../models/user.model.js';
import { AppError, asyncHandler, sendSuccess, validate } from '../utils/http.js';

const applicationSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  address: z.string().trim().min(2).max(200),
  description: z.string().trim().min(10).max(2000),
}).strict();

export const submitManagerApplication = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw new AppError(404, 'User not found');

  if (user.role === 'MANAGER' || user.role === 'CATERING_MANAGER') {
    throw new AppError(400, 'You are already a catering manager');
  }

  if (user.managerApplication?.status === 'Pending') {
    throw new AppError(409, 'You already have a pending catering manager application');
  }

  const data = validate(applicationSchema, req.body);
  user.managerApplication = {
    status: 'Pending',
    ...data,
    submittedAt: new Date(),
  };
  await user.save();

  return sendSuccess(res, user.managerApplication, {
    statusCode: 201,
    message: 'Your catering manager application was submitted',
  });
});

export const getMyManagerApplication = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id).select('managerApplication role').lean();
  if (!user) throw new AppError(404, 'User not found');
  return sendSuccess(res, { role: user.role, application: user.managerApplication ?? null });
});
