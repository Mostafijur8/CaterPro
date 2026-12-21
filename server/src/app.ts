import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Health Check API
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'CaterPro API is running successfully!',
    status: 'Running'
  });
});

app.get('/api/db-health', (_req, res) => {
  const isConnected = mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    success: isConnected,
    database: isConnected ? 'Connected' : 'Disconnected',
  });
});

export default app;
