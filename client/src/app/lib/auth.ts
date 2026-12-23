import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { jwt } from 'better-auth/plugins';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import {
  getAddressValidationError,
  getEmailValidationError,
  getNameValidationError,
  getPasswordValidationError,
  getPhoneValidationError,
} from './auth-utils';
import { getMongoClient } from './mongodb';

async function createAuth() {
  const client = await getMongoClient();
  const db = client.db();
  const appUrl = (
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000'
  ).replace(/\/$/, '');

  // Resolve the base URL from the incoming request so OAuth callbacks always
  // return to the host the user is actually on (production domain, Vercel
  // preview deployment, or localhost during development).
  const allowedHosts = new Set<string>([new URL(appUrl).host, 'localhost:*', '127.0.0.1:*']);
  for (const deploymentUrl of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (!deploymentUrl) continue;
    try {
      const normalized = deploymentUrl.includes('://')
        ? deploymentUrl
        : `https://${deploymentUrl}`;
      allowedHosts.add(new URL(normalized).host);
    } catch {
      // Ignore malformed deployment URL env vars.
    }
  }

  return betterAuth({
    database: mongodbAdapter(db, {
      client,
    }),
    plugins: [
      jwt({
        jwt: {
          issuer: appUrl,
          audience: appUrl,
          definePayload: async ({ user }) => ({
            role: typeof user.role === 'string' ? user.role : 'CUSTOMER',
          }),
        },
      }),
    ],
    baseURL: {
      allowedHosts: Array.from(allowedHosts),
      fallback: appUrl,
      protocol: 'auto',
    },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },

    // Better Auth defaults to 3 auth attempts per 10 seconds per IP in
    // production, which is easy to hit during sign-up/login flows. These
    // limits still slow brute-force attempts while allowing normal use.
    rateLimit: {
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-in/social': { window: 60, max: 10 },
        '/sign-up/email': { window: 60, max: 5 },
      },
    },

    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      },
    },

    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
        requireLocalEmailVerified: false,
      },
    },

    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'CUSTOMER',
          input: false,
        },
        phone: {
          type: 'string',
          required: false,
          defaultValue: '',
          input: true,
        },
        address: {
          type: 'string',
          required: false,
          defaultValue: '',
          input: true,
        },
        isActive: {
          type: 'boolean',
          required: false,
          defaultValue: true,
          input: false,
        },
        businessName: { type: 'string', required: false, defaultValue: '', input: true },
        businessDescription: { type: 'string', required: false, defaultValue: '', input: true },
        businessImage: { type: 'string', required: false, defaultValue: '', input: true },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-in/email') {
          const body = (ctx.body ?? {}) as Record<string, unknown>;
          const email =
            typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

          if (email) {
            const user = await db.collection('user').findOne({ email });
            if (user?.isActive === false) {
              throw new APIError('FORBIDDEN', {
                code: 'ACCOUNT_DEACTIVATED',
                message: 'This account has been deactivated. Contact an administrator.',
              });
            }
          }

          return;
        }

        if (ctx.path !== '/sign-up/email') return;

        const body = (ctx.body ?? {}) as Record<string, unknown>;

        // Role is assigned by the server only. Reject any attempt to supply it.
        if (body.role !== undefined) {
          throw new APIError('FORBIDDEN', {
            code: 'ROLE_NOT_ALLOWED',
            message: 'You cannot choose your own role.',
          });
        }

        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
        const address = typeof body.address === 'string' ? body.address.trim() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        const nameError = getNameValidationError(name);
        if (nameError) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_NAME', message: nameError });
        }

        const emailError = getEmailValidationError(email);
        if (emailError) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL', message: emailError });
        }

        const phoneError = getPhoneValidationError(phone);
        if (phoneError) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_PHONE', message: phoneError });
        }

        const addressError = getAddressValidationError(address);
        if (addressError) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_ADDRESS', message: addressError });
        }

        const passwordError = getPasswordValidationError(password);
        if (passwordError) {
          throw new APIError('BAD_REQUEST', { code: 'WEAK_PASSWORD', message: passwordError });
        }

        ctx.body = {
          ...body,
          name,
          email: email.toLowerCase(),
          phone,
          address,
        };
      }),
    },
  });
}

export type AppAuth = Awaited<ReturnType<typeof createAuth>>;

type AuthGlobal = typeof globalThis & {
  __caterproAuthPromise?: Promise<AppAuth>;
};

const globalForAuth = globalThis as AuthGlobal;

/**
 * Lazily creates the Better Auth instance once the MongoDB client is connected.
 * Keeping this out of module scope prevents serverless instances from starting
 * background index work before a request actually needs the database.
 */
export function getAuth(): Promise<AppAuth> {
  if (!globalForAuth.__caterproAuthPromise) {
    globalForAuth.__caterproAuthPromise = createAuth().catch((error: unknown) => {
      globalForAuth.__caterproAuthPromise = undefined;
      throw error;
    });
  }

  return globalForAuth.__caterproAuthPromise;
}
