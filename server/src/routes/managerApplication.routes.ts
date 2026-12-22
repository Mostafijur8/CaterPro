import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getMyManagerApplication,
  submitManagerApplication,
} from '../controllers/managerApplication.controller.js';

const router = Router();
router.get('/mine', requireAuth, getMyManagerApplication);
router.post('/', requireAuth, submitManagerApplication);

export default router;
