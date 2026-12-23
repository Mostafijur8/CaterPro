import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { MongoClient } from 'mongodb';

let authPromise: ReturnType<typeof createAuth> | undefined;
let mongoClientPromise: Promise<MongoClient> | undefined;

function getAuthMongoClient() {
  if (!mongoClientPromise) {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error('MONGODB_URI is missing in environment variables');
    }

    const client = new MongoClient(mongoURI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });

    mongoClientPromise = client.connect().catch((error: unknown) => {
      mongoClientPromise = undefined;
      throw error;
    });
  }

  return mongoClientPromise;
}

/**
 * Creates a minimal Better Auth instance that shares the existing MongoDB
 * database and BETTER_AUTH_SECRET with the Next.js auth handler.
 *
 * This does NOT implement a separate authentication system: it only allows
 * the Express API to validate sessions issued by the existing Better Auth
 * setup (same user/session collections and same signed cookie).
 */
async function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error('BETTER_AUTH_SECRET is missing in environment variables');
  }

  const client = await getAuthMongoClient();
  const db = client.db();

  return betterAuth({
    database: mongodbAdapter(db, {
      client,
    }),
    plugins: [
      jwt({
        jwt: {
          issuer:
            process.env.BETTER_AUTH_URL ||
            process.env.NEXT_PUBLIC_APP_URL ||
            process.env.CLIENT_URL ||
            'http://localhost:3000',
          audience:
            process.env.BETTER_AUTH_URL ||
            process.env.NEXT_PUBLIC_APP_URL ||
            process.env.CLIENT_URL ||
            'http://localhost:3000',
          definePayload: async ({ user }) => ({
            role: typeof user.role === 'string' ? user.role : 'CUSTOMER',
          }),
        },
      }),
    ],
    secret,
    baseURL:
      process.env.BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.CLIENT_URL ||
      'http://localhost:3000',
    emailAndPassword: {
      enabled: true,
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
  });
}

export function getAuth() {
  if (!authPromise) {
    authPromise = createAuth().catch((error: unknown) => {
      authPromise = undefined;
      throw error;
    });
  }

  return authPromise;
}
