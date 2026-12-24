import { Router } from 'express';
import {
  createPayment,
  getPaymentById,
  getPaymentHistory,
  getPayments,
  sslcommerzCancel,
  sslcommerzFail,
  sslcommerzIpn,
  sslcommerzSuccess,
  verifyPayment,
} from '../controllers/payment.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Public SSLCommerz callbacks (POST application/x-www-form-urlencoded).
// Every callback result is verified server-side before a payment changes state.
router.post('/sslcommerz/success', sslcommerzSuccess);
router.post('/sslcommerz/fail', sslcommerzFail);
router.post('/sslcommerz/cancel', sslcommerzCancel);
router.post('/sslcommerz/ipn', sslcommerzIpn);
// Backward-compatible webhook path, now handled by the SSLCommerz IPN flow.
router.post('/webhook', sslcommerzIpn);

// Customer payment flow
router.post('/create', requireAuth, createPayment);
router.post('/initiate', requireAuth, createPayment);
router.post('/verify', requireAuth, verifyPayment);
router.get('/history', requireAuth, getPaymentHistory);

// Manager/Admin overview
router.get('/', requireAuth, requireRole('MANAGER', 'ADMIN'), getPayments);

// Shared (ownership enforced in controller)
router.get('/:id', requireAuth, getPaymentById);

export default router;
