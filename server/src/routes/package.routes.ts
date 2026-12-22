import { Router } from 'express';
import {
  createPackage,
  deletePackage,
  getPackageById,
  getPackages,
  updatePackage,
} from '../controllers/package.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Public listing with search, filter, sort and pagination
router.get('/', optionalAuth, getPackages);

// Public package details
router.get('/:id', optionalAuth, getPackageById);

// Manager/Admin package management
router.post('/', requireAuth, requireRole('MANAGER', 'ADMIN'), createPackage);
router.patch('/:id', requireAuth, requireRole('MANAGER', 'ADMIN'), updatePackage);
router.delete('/:id', requireAuth, requireRole('MANAGER', 'ADMIN'), deletePackage);

export default router;
