import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError, sendError } from '../utils/http.js';

export function notFound(req: Request, res: Response) {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;

  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));

    return sendError(res, 400, 'Validation failed', errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, 400, `Invalid ${err.path || 'identifier'}`);
  }

  if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000) {
    return sendError(res, 409, 'A record with the same unique value already exists');
  }

  if (err instanceof SyntaxError && 'body' in err) {
    return sendError(res, 400, 'Invalid JSON body');
  }

  console.error('Unhandled API error:', err);

  return sendError(res, 500, 'Internal server error');
}
