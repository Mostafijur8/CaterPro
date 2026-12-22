import { Router } from 'express';
import {
  createPackage,
  getPackageById,
  getPackages,
} from '../controllers/package.controller.js';

const router = Router();

// List active catering packages
router.get('/', getPackages);

// Get a single catering package by ID
router.get('/:id', getPackageById);

// Create a new catering package
router.post('/', createPackage);

export default router;

