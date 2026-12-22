import { Router } from 'express';
import {
  createPayment,
  getPaymentById,
  getPaymentHistory,
  getPayments,
  paymentWebhook,
  verifyPayment,
} from '../controllers/payment.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Public gateway webhook (signature verified in controller)
router.post('/webhook', paymentWebhook);

// Customer payment flow
router.post('/create', requireAuth, createPayment);
router.post('/verify', requireAuth, verifyPayment);
router.get('/history', requireAuth, getPaymentHistory);

// Manager/Admin overview
router.get('/', requireAuth, requireRole('MANAGER', 'ADMIN'), getPayments);

// Shared (ownership enforced in controller)
router.get('/:id', requireAuth, getPaymentById);

export default router;
