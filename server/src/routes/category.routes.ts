import { Router } from 'express';
import { getCategories, getCategoryById } from '../controllers/category.controller.js';
import { optionalAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.get('/:id', optionalAuth, getCategoryById);

export default router;
