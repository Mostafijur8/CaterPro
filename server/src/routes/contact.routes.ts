import { Router } from 'express';
import {
  createContactMessage,
  deleteContactMessage,
  getContactMessageById,
  getContactMessages,
  updateContactMessage,
} from '../controllers/contact.controller.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Public submit (userId is attached automatically when signed in)
router.post('/', optionalAuth, createContactMessage);

// Admin management
router.get('/', requireAuth, requireRole('ADMIN'), getContactMessages);
router.get('/:id', requireAuth, requireRole('ADMIN'), getContactMessageById);
router.patch('/:id', requireAuth, requireRole('ADMIN'), updateContactMessage);
router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteContactMessage);

export default router;
