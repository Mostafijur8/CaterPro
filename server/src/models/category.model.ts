import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_CATEGORIES = [
  {
    name: 'Wedding',
    description: 'Elegant full-service catering for weddings and receptions.',
  },
  {
    name: 'Corporate',
    description: 'Professional catering for meetings, conferences, and company events.',
  },
  {
    name: 'Birthday',
    description: 'Fun and flavorful spreads for birthday celebrations.',
  },
  {
    name: 'Outdoor',
    description: 'Fresh catering for garden parties, picnics, and open-air events.',
  },
  {
    name: 'Family',
    description: 'Comforting menus for family gatherings and intimate celebrations.',
  },
] as const;

export function slugifyCategory(name: string) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [60, 'Category name must be 60 characters or fewer'],
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: [80, 'Category slug must be 80 characters or fewer'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description must be 500 characters or fewer'],
    },
    image: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Image URL must be 1000 characters or fewer'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
categorySchema.index({ isActive: 1, name: 1 });

const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>('Category', categorySchema);

/**
 * Makes sure the built-in service categories exist on a fresh database without
 * overwriting anything an admin has already customised.
 */
export async function ensureDefaultCategories() {
  const existingCount = await Category.estimatedDocumentCount();

  if (existingCount > 0) return;

  await Category.bulkWrite(
    DEFAULT_CATEGORIES.map((category) => ({
      updateOne: {
        filter: { slug: slugifyCategory(category.name) },
        update: {
          $setOnInsert: {
            ...category,
            slug: slugifyCategory(category.name),
            image: '',
            isActive: true,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  ).catch(async (error: unknown) => {
    // Two concurrent requests can both observe an empty collection. Ignore
    // duplicate-key races after confirming the defaults now exist.
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const count = await Category.estimatedDocumentCount();
      if (count > 0) return;
    }
    throw error;
  });
}

export default Category;
