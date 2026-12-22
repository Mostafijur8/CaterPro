import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { getAuth } from '../config/auth.js';
import { sendError } from '../utils/http.js';
import { normalizeRole, type AppRole, type AuthUser } from '../utils/roles.js';

function getAlternateCookieHeader(cookieHeader: string | null) {
  if (!cookieHeader) return null;

  if (cookieHeader.includes('__Secure-better-auth.session_token=')) {
    return cookieHeader.replace(/__Secure-better-auth\.session_token=/g, 'better-auth.session_token=');
  }

  if (cookieHeader.includes('better-auth.session_token=')) {
    return cookieHeader.replace(/(^|;\s*)better-auth\.session_token=/g, '$1__Secure-better-auth.session_token=');
  }

  return null;
}

async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const auth = await getAuth();
  const headers = fromNodeHeaders(req.headers);
  let session = await auth.api.getSession({ headers });

  // Better Auth prefixes the session cookie with `__Secure-` when its base URL
  // uses HTTPS. In local development the cookie may be plain while the shared
  // env points at the deployed HTTPS URL (or vice-versa), so retry with the
  // alternate cookie name while keeping the same token and signature.
  if (!session) {
    const alternateCookie = getAlternateCookieHeader(headers.get('cookie'));

    if (alternateCookie) {
      const retryHeaders = new Headers(headers);
      retryHeaders.set('cookie', alternateCookie);
      session = await auth.api.getSession({ headers: retryHeaders });
    }
  }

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
