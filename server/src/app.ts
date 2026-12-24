import 'dotenv/config';
import './types/express.js';
import express, { type Request } from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import packageRoutes from './routes/package.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import reviewRoutes, { packageReviewRouter } from './routes/review.routes.js';
import contactRoutes from './routes/contact.routes.js';
import categoryRoutes from './routes/category.routes.js';
import adminRoutes from './routes/admin.routes.js';
import managerApplicationRoutes from './routes/managerApplication.routes.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import { chatRouter } from './models/chat/caht.route.js';


const app = express();

let databaseReady: Promise<void> | null = null;

function ensureDatabaseConnected() {
  if (!databaseReady) {
    databaseReady = connectDB().catch((error: unknown) => {
      databaseReady = null;
      throw error;
    });
  }

  return databaseReady;
}

function getAllowedOrigins() {
  const configured = [
    process.env.CLIENT_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.BETTER_AUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    'http://localhost:3000',
  ].filter(Boolean) as string[];

  return new Set(
    configured
      .flatMap((value) => value.split(','))
      .map((value) => value.trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
}

// Middlewares
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const normalizedOrigin = origin.replace(/\/$/, '');
      return callback(null, getAllowedOrigins().has(normalizedOrigin));
    },
    credentials: true,
  }),
);

app.use(
  express.json({
    limit: '20mb',
    verify: (req, _res, buf) => {
      (req as Request).rawBody = buf;
    },
  }),
);

// SSLCommerz redirects and IPN posts use application/x-www-form-urlencoded.
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

app.use(async (_req, _res, next) => {
  try {
    await ensureDatabaseConnected();
    next();
  } catch (error) {
    next(error);
  }
});

// Routes
app.use('/api/packages/:packageId/reviews', packageReviewRouter);
app.use('/api/packages', packageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/contact-messages', contactRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/manager-applications', managerApplicationRoutes);
app.use('/api/chat', chatRouter);

// Health Check API
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'CaterPro API is running successfully!',
    status: 'Running',
  });
});

// Database Health Check API
app.get('/api/db-health', async (_req, res) => {
  try {
    await connectDB();

    res.status(200).json({
      success: true,
      database: 'Connected',
    });
  } catch (error) {
    console.error('Database health check failed:', error);

    res.status(503).json({
      success: false,
      database: 'Disconnected',
      message: 'Database connection failed',
    });
  }
});

app.use(notFound);
app.use(errorHandler);

export default app;
