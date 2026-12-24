import { Request, Response } from 'express';
import Category, {
  ensureDefaultCategories,
  slugifyCategory,
} from '../models/category.model.js';
import Package from '../models/package.model.js';
import {
  AppError,
  asyncHandler,
  escapeRegex,
  getParam,
  getQueryString,
  isValidObjectId,
  sendSuccess,
  validate,
} from '../utils/http.js';
import { normalizeRole } from '../utils/roles.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';

const CATEGORY_FIELDS = 'name slug description image isActive createdAt updatedAt';

async function queryCategories(filter: Record<string, unknown>) {
  return Category.find(filter).select(CATEGORY_FIELDS).sort({ name: 1 }).lean();
}

async function buildCategoryList(includeInactive: boolean) {
  const filter = includeInactive ? {} : { isActive: true };
  const [initialCategories, packageCounts] = await Promise.all([
    queryCategories(filter),
    Package.aggregate([
      {
        $group: {
          _id: '$category',
          packageCount: { $sum: 1 },
          activePackageCount: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  let categories = initialCategories;

  // Seed built-in categories only when the collection has no rows yet, avoiding
  // an extra count query on every public /api/categories request.
  if (categories.length === 0) {
    await ensureDefaultCategories();
    categories = await queryCategories(filter);
  }

  const countsByCategory = new Map(
    packageCounts.map((row) => [String(row._id).trim().toLowerCase(), row]),
  );

  return categories.map((category) => {
    const counts = countsByCategory.get(category.name.trim().toLowerCase());

    return {
      ...category,
      packageCount: counts?.packageCount ?? 0,
      activePackageCount: counts?.activePackageCount ?? 0,
    };
  });
}

async function findCategoryById(id: string | undefined) {
  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Category not found');
  }

  const category = await Category.findById(id);

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  return category;
}

async function assertCategoryNameAvailable(name: string, excludeId?: string) {
  const filter: Record<string, unknown> = {
    name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i'),
  };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const duplicate = await Category.findOne(filter).select('_id name').lean();

  if (duplicate) {
    throw new AppError(409, `A category named "${duplicate.name}" already exists`);
  }
}

async function generateUniqueSlug(name: string, excludeId?: string) {
  const base = slugifyCategory(name) || 'category';
  let candidate = base;

  for (let suffix = 1; suffix <= 50; suffix += 1) {
    const filter: Record<string, unknown> = { slug: candidate };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const exists = await Category.exists(filter);

    if (!exists) return candidate;

    candidate = `${base}-${suffix + 1}`;
  }

  throw new AppError(409, 'Could not generate a unique slug for this category');
}

export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const isAdmin = req.user ? normalizeRole(req.user.role) === 'ADMIN' : false;
  const includeInactive =
    isAdmin && getQueryString(req.query.includeInactive) === 'true';

  const categories = await buildCategoryList(includeInactive);
  return sendSuccess(res, categories);
});

export const getAdminCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await buildCategoryList(true);
  return sendSuccess(res, categories);
});

export const getCategoryById = asyncHandler(async (req: Request, res: Response) => {
  const id = getParam(req, 'id');

  if (!isValidObjectId(id)) {
    throw new AppError(404, 'Category not found');
  }

  const isAdmin = req.user ? normalizeRole(req.user.role) === 'ADMIN' : false;
  const category = await Category.findById(id).select(CATEGORY_FIELDS).lean();

  if (!category) {
    throw new AppError(404, 'Category not found');
  }

  if (!category.isActive && !isAdmin) {
    throw new AppError(404, 'Category not found');
  }

  const [counts] = await Package.aggregate([
    { $match: { category: category.name } },
    {
      $group: {
        _id: null,
        packageCount: { $sum: 1 },
        activePackageCount: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
        },
      },
    },
  ]);

  return sendSuccess(res, {
    ...category,
    packageCount: counts?.packageCount ?? 0,
    activePackageCount: counts?.activePackageCount ?? 0,
  });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultCategories();

  const data = validate(createCategorySchema, req.body);
  await assertCategoryNameAvailable(data.name);

  const category = await Category.create({
    name: data.name,
    slug: await generateUniqueSlug(data.name),
    description: data.description,
    image: data.image,
    isActive: data.isActive,
  });

  return sendSuccess(
    res,
    {
      ...category.toObject(),
      packageCount: 0,
      activePackageCount: 0,
    },
    {
      statusCode: 201,
      message: 'Category created successfully',
    },
  );
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultCategories();

  const id = getParam(req, 'id');
  const data = validate(updateCategorySchema, req.body);
  const category = await findCategoryById(id);
  const previousName = category.name;

  if (data.name !== undefined && data.name.toLowerCase() !== previousName.toLowerCase()) {
    await assertCategoryNameAvailable(data.name, id);
    category.name = data.name;
    category.slug = await generateUniqueSlug(data.name, id);
  }

  if (data.description !== undefined) category.description = data.description;
  if (data.image !== undefined) category.image = data.image;
  if (data.isActive !== undefined) category.isActive = data.isActive;

  await category.save();

  if (category.name !== previousName) {
    await Package.updateMany(
      { category: new RegExp(`^${escapeRegex(previousName)}$`, 'i') },
      { $set: { category: category.name } },
    );
  }

  const [counts] = await Package.aggregate([
    { $match: { category: category.name } },
    {
      $group: {
        _id: null,
        packageCount: { $sum: 1 },
        activePackageCount: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
        },
      },
    },
  ]);

  return sendSuccess(
    res,
    {
      ...category.toObject(),
      packageCount: counts?.packageCount ?? 0,
      activePackageCount: counts?.activePackageCount ?? 0,
    },
    { message: 'Category updated successfully' },
  );
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  await ensureDefaultCategories();

  const category = await findCategoryById(getParam(req, 'id'));
  const totalCategories = await Category.countDocuments();

  if (totalCategories <= 1) {
    throw new AppError(400, 'At least one service category is required');
  }

  const packageCount = await Package.countDocuments({
    category: new RegExp(`^${escapeRegex(category.name)}$`, 'i'),
  });

  if (packageCount > 0) {
    throw new AppError(
      409,
      `Cannot delete a category assigned to ${packageCount} package${packageCount === 1 ? '' : 's'}. Reassign those packages or mark the category inactive instead.`,
    );
  }

  await category.deleteOne();

  return sendSuccess(
    res,
    { _id: category._id },
    { message: 'Category deleted successfully' },
  );
});
