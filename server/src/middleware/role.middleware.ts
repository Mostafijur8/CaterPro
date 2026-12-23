import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../utils/http.js';
import { normalizeRole, type AppRole } from '../utils/roles.js';

export function requireRole(...roles: AppRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 401, 'Authentication required. Please sign in first.');
    }

    const role = normalizeRole(req.user.role);
    if (!roles.includes(role)) {
      return sendError(res, 403, 'You do not have permission to perform this action.');
    }

    next();
  };
}
