import { Request, Response } from 'express';
import Package from '../models/package.model.js';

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
