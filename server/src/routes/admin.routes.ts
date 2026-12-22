import { Router } from 'express';
import {
  deleteUser,
  getDashboardStats,
  getRecentBookings,
  getRevenue,
  getUserById,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// All admin routes are protected
router.use(requireAuth, requireRole('ADMIN'));

// Dashboard
router.get('/dashboard', getDashboardStats);
router.get('/dashboard/stats', getDashboardStats);
router.get('/dashboard/revenue', getRevenue);
router.get('/dashboard/recent-bookings', getRecentBookings);

// User management
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);

export default router;
