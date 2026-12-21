
import { Router } from 'express';
import { createPackage } from '../controllers/package.controller.js';

const router = Router();

// Create a new catering package
router.post('/', createPackage);

export default router;
