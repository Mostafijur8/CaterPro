import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPackage extends Document {
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems: string[];
  additionalInfo: string;
  isActive: boolean;
  manager: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const packageSchema = new Schema<IPackage>(
  {
    name: {
      type: String,
      required: [true, 'Package name is required'],
      trim: true,
    },

    description: {
      type: String,
      required: [true, 'Package description is required'],
      trim: true,
    },

    category: {
      type: String,
      required: [true, 'Package category is required'],
      enum: ['Wedding', 'Corporate', 'Birthday', 'Outdoor', 'Family'],
    },

    pricePerPerson: {
      type: Number,
      required: [true, 'Price per person is required'],
    },

    minGuests: {
      type: Number,
      required: [true, 'Minimum guests is required'],
    },

    images: {
      type: [String],
      default: [],
    },

    menuItems: {
      type: [String],
      default: [],
    },

    additionalInfo: {
      type: String,
      trim: true,
      default: '',
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    manager: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

packageSchema.index({ isActive: 1, category: 1, pricePerPerson: 1 });
packageSchema.index({ isActive: 1, createdAt: -1 });
packageSchema.index({ manager: 1 });

const Package: Model<IPackage> =
  mongoose.models.Package || mongoose.model<IPackage>('Package', packageSchema);

export default Package;
