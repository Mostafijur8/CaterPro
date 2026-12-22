import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  getCategories,
  getCategoryById,
  updateCategory,
} from '../controllers/category.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.post('/', requireAuth, requireRole('ADMIN'), createCategory);
router.get('/admin/all', requireAuth, requireRole('ADMIN'), getAdminCategories);
router.get('/:id', optionalAuth, getCategoryById);
router.patch('/:id', requireAuth, requireRole('ADMIN'), updateCategory);
router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteCategory);

export default router;
