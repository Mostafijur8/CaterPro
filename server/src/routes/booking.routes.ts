import { Router } from 'express';
import {
  acceptBooking,
  cancelBooking,
  createBooking,
  deleteBooking,
  downloadBookingQuotation,
  getBookingById,
  getManagerBookings,
  getMyBookings,
  rejectBooking,
  reviewBookingActivity,
  updateBooking,
  updateBookingStatus,
} from '../controllers/booking.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Customer
router.post('/', requireAuth, createBooking);
router.get('/my-bookings', requireAuth, getMyBookings);

// Manager/Admin
router.get('/manager', requireAuth, requireRole('MANAGER', 'ADMIN'), getManagerBookings);
router.get('/', requireAuth, requireRole('MANAGER', 'ADMIN'), getManagerBookings);

// Shared (ownership enforced in controllers)
router.get('/:id/quotation', requireAuth, downloadBookingQuotation);
router.get('/:id', requireAuth, getBookingById);
router.patch('/:id', requireAuth, updateBooking);
router.patch('/:id/cancel', requireAuth, cancelBooking);
router.delete('/:id', requireAuth, deleteBooking);

// Manager/Admin status actions
router.patch('/:id/status', requireAuth, requireRole('MANAGER', 'ADMIN'), updateBookingStatus);
router.patch('/:id/review', requireAuth, requireRole('ADMIN'), reviewBookingActivity);
router.patch('/:id/accept', requireAuth, requireRole('MANAGER', 'ADMIN'), acceptBooking);
router.patch('/:id/reject', requireAuth, requireRole('MANAGER', 'ADMIN'), rejectBooking);

export default router;
