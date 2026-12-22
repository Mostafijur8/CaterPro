import { Request, Response } from 'express';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Package from '../models/package.model.js';

export const getPackages = async (_req: Request, res: Response) => {
  try {
    await connectDB();

    const packages = await Package.find({ isActive: true }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: packages,
    });
  } catch (error) {
    console.error('Get packages error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch packages',
    });
  }
};

export const getPackageById = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: 'Package not found',
      });
    }

    await connectDB();

    const cateringPackage = await Package.findById(id);

    if (!cateringPackage) {
      return res.status(404).json({
        success: false,
        message: 'Package not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: cateringPackage,
    });
  } catch (error) {
    console.error('Get package error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch package',
    });
  }
};

export const createPackage = async (req: Request, res: Response) => {
  try {
    const { name, description, category, pricePerPerson, minGuests, images } = req.body;

    // Required field validation
    if (
      !name ||
      !description ||
      !category ||
      pricePerPerson === undefined ||
      minGuests === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    await connectDB();

    // Create package
    const newPackage = await Package.create({
      name,
      description,
      category,
      pricePerPerson,
      minGuests,
      images: images || [],

      // Temporary manager ID for development.
      // Replace with authenticated manager ID after auth integration.
      manager: req.body.manager,
    });

    return res.status(201).json({
      success: true,
      message: 'Package created successfully',
      data: newPackage,
    });
  } catch (error) {
    console.error('Create package error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to create package',
    });
  }
};
