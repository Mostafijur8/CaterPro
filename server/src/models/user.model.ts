import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  role: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  businessName?: string;
  businessDescription?: string;
  businessImage?: string;
  managerApplication?: {
    status: 'Pending' | 'Approved' | 'Rejected';
    businessName: string;
    phone: string;
    address: string;
    description: string;
    submittedAt: Date;
    reviewedAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Read/write model mapped to the `user` collection managed by Better Auth.
 * It mirrors the Better Auth user schema so existing auth data stays the
 * single source of truth.
 */
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    image: {
      type: String,
    },
    role: {
      type: String,
      default: 'CUSTOMER',
    },
    phone: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    businessName: { type: String, trim: true, default: '' },
    businessDescription: { type: String, trim: true, default: '' },
    businessImage: { type: String, trim: true, default: '' },
    managerApplication: {
      type: {
        status: {
          type: String,
          enum: ['Pending', 'Approved', 'Rejected'],
          default: 'Pending',
        },
        businessName: { type: String, trim: true, default: '' },
        phone: { type: String, trim: true, default: '' },
        address: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
        submittedAt: { type: Date, default: Date.now },
        reviewedAt: { type: Date },
      },
      default: undefined,
    },
  },
  {
    timestamps: true,
    collection: 'user',
    strict: false,
  },
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);

export default User;
