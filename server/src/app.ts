import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import packageRoutes from './routes/package.routes.js';

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/api/packages', packageRoutes);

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

export default app;
