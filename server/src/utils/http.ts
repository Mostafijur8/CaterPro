import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';

export class AppError extends Error {
  statusCode: number;
  errors?: unknown;

  constructor(statusCode: number, message: string, errors?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export const asyncHandler =
  (handler: AsyncHandler) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SuccessOptions {
  statusCode?: number;
  message?: string;
  pagination?: PaginationMeta;
  extra?: Record<string, unknown>;
}

export function sendSuccess<T>(res: Response, data: T, options: SuccessOptions = {}) {
  const body: Record<string, unknown> = {
    success: true,
  };

  if (options.message) body.message = options.message;
  body.data = data;

  if (options.pagination) body.pagination = options.pagination;
  if (options.extra) Object.assign(body, options.extra);

  return res.status(options.statusCode ?? 200).json(body);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: unknown,
) {
  const body: Record<string, unknown> = {
    success: false,
    message,
  };

  if (errors !== undefined) body.errors = errors;

  return res.status(statusCode).json(body);
}

export function formatZodIssues(error: ZodError) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function validate<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new AppError(400, 'Validation failed', formatZodIssues(result.error));
  }

  return result.data;
}

export function getQueryString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];

  return undefined;
}

export function getParam(req: Request, name: string): string | undefined {
  const value = (req.params as Record<string, string | string[] | undefined>)[name];

  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value[0];

  return undefined;
}

export function parsePagination(
  query: Request['query'],
  defaults: { page?: number; limit?: number } = {},
  maxLimit = 100,
) {
  const rawPage = getQueryString(query.page);
  const rawLimit = getQueryString(query.limit);

  const parsedPage = rawPage === undefined ? defaults.page ?? 1 : Number(rawPage);
  const parsedLimit = rawLimit === undefined ? defaults.limit ?? 10 : Number(rawLimit);

  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : defaults.limit ?? 10;
  const limit = Math.min(safeLimit, maxLimit);

  return { page, limit };
}

export function buildPagination(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

export function assertObjectId(value: unknown, label = 'id') {
  if (!isValidObjectId(value)) {
    throw new AppError(400, `Invalid ${label}`);
  }

  return value;
}
