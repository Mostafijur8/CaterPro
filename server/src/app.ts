import express from 'express';
import cors from 'cors';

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

export default app;
