import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type ContactMessageStatus = 'New' | 'Read' | 'Replied' | 'Archived';

export const CONTACT_MESSAGE_STATUSES: ContactMessageStatus[] = [
  'New',
  'Read',
  'Replied',
  'Archived',
];

export interface IContactMessage extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  userId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name must be 100 characters or fewer'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email must be 254 characters or fewer'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [24, 'Phone must be 24 characters or fewer'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [150, 'Subject must be 150 characters or fewer'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [3000, 'Message must be 3000 characters or fewer'],
    },
    status: {
      type: String,
      enum: CONTACT_MESSAGE_STATUSES,
      default: 'New',
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
);

contactMessageSchema.index({ createdAt: -1 });

const ContactMessage: Model<IContactMessage> =
  mongoose.models.ContactMessage ||
  mongoose.model<IContactMessage>('ContactMessage', contactMessageSchema);

export default ContactMessage;
