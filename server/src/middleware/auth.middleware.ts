import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { getAuth } from '../config/auth.js';
import { sendError } from '../utils/http.js';
import { normalizeRole, type AppRole, type AuthUser } from '../utils/roles.js';

async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) return null;

  const sessionUser = session.user as typeof session.user & {
    role?: string;
    phone?: string;
    address?: string;
  };

  return {
    id: String(sessionUser.id),
    name: sessionUser.name ?? '',
    email: sessionUser.email ?? '',
    role: normalizeRole(sessionUser.role),
    phone: sessionUser.phone,
    address: sessionUser.address,
    image: sessionUser.image ?? null,
    emailVerified: Boolean(sessionUser.emailVerified),
  };
}

/**
 * Attaches req.user when a valid Better Auth session exists; otherwise
 * continues as an anonymous request.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await resolveAuthUser(req);
    if (user) req.user = user;
    next();
  } catch (error) {
    console.error('Optional auth resolution failed:', error);
    next();
  }
}

/**
 * Requires a valid Better Auth session cookie.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveAuthUser(req);

    if (!user) {
      return sendError(res, 401, 'Authentication required. Please sign in first.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Restricts access to one or more roles. Must be used after requireAuth.
 */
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
