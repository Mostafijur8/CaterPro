import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { getAuth } from '../config/auth.js';
import User from '../models/user.model.js';
import { sendError } from '../utils/http.js';
import { normalizeRole, type AuthUser } from '../utils/roles.js';

const authBaseUrl = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.CLIENT_URL ||
  'http://localhost:3000'
).replace(/\/$/, '');
const jwks = createRemoteJWKSet(new URL('/api/auth/jwks', authBaseUrl));
const jwtAudience = authBaseUrl;
const jwtIssuer = authBaseUrl;

async function resolveBearerUser(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization;
  if (!header) return null;

  const [scheme, token] = header.split(/\s+/, 2);
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw new Error('Invalid Authorization header');
  }

  const { payload } = await jwtVerify(token, jwks, {
    issuer: jwtIssuer,
    audience: jwtAudience,
  });

  if (!payload.sub) return null;

  const user = await User.findById(payload.sub)
    .select('name email role phone address image emailVerified isActive')
    .lean();

  if (!user || user.isActive === false) return null;

  return {
    id: String(user._id),
    name: user.name ?? '',
    email: user.email ?? '',
    role: normalizeRole(user.role),
    phone: user.phone,
    address: user.address,
    image: user.image ?? null,
    emailVerified: Boolean(user.emailVerified),
  };
}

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
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  // Anonymous public requests carry no credentials at all; skip the session
  // lookup (and its auth/database overhead) when there is nothing to resolve.
  if (!req.headers.authorization && !req.headers.cookie) {
    next();
    return;
  }

  try {
    const user = req.headers.authorization
      ? await resolveBearerUser(req)
      : await resolveAuthUser(req);
    if (user) req.user = user;
    next();
  } catch (error) {
    if (req.headers.authorization) {
      return sendError(res, 401, 'Invalid or expired authentication token.');
    }
    console.error('Optional auth resolution failed:', error);
    next();
  }
}

/**
 * Requires a valid Better Auth session cookie.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    const user = header
      ? await resolveBearerUser(req)
      : await resolveAuthUser(req);

    if (!user) {
      return sendError(res, 401, 'Authentication required. Please sign in first.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (req.headers.authorization) {
      return sendError(res, 401, 'Invalid or expired authentication token.');
    }
    next(error);
  }
}

export { requireRole } from './role.middleware.js';

