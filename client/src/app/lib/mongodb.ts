import { MongoClient } from 'mongodb';

type MongoGlobal = typeof globalThis & {
  __caterproMongoClientPromise?: Promise<MongoClient>;
};

const globalForMongo = globalThis as MongoGlobal;

/**
 * Returns a shared, explicitly connected MongoClient.
 *
 * Caching the connection promise keeps Vercel/serverless invocations from
 * opening a new pool per request, while awaiting connect() avoids the driver
 * leaving a closed topology behind after a failed implicit connect attempt.
 */
export function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo.__caterproMongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI is not configured.');
    }

    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });

    globalForMongo.__caterproMongoClientPromise = client.connect().catch((error: unknown) => {
      // Never cache a failed connection: the driver closes its topology on a
      // failed connect and the next request needs a fresh client.
      globalForMongo.__caterproMongoClientPromise = undefined;
      throw error;
    });
  }

  return globalForMongo.__caterproMongoClientPromise;
}
