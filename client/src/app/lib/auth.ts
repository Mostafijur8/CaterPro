import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { MongoClient } from 'mongodb';
import {
  getAddressValidationError,
  getEmailValidationError,
  getNameValidationError,
  getPasswordValidationError,
  getPhoneValidationError,
} from './auth-utils';

const client = new MongoClient(process.env.MONGODB_URI!);
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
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
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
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
