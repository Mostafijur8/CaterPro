import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type AiPendingActionStatus =
  | 'Pending'
  | 'Processing'
  | 'Completed'
  | 'Failed'
  | 'Cancelled'
  | 'Expired';

export interface IAiPendingAction extends Document {
  confirmationId: string;
  userId: Types.ObjectId;
  role: string;
  conversationId?: string;
  toolName: string;
  args: unknown;
  summary: string;
  status: AiPendingActionStatus;
  expiresAt: Date;
  processingAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const aiPendingActionSchema = new Schema<IAiPendingAction>(
  {
    confirmationId: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    conversationId: { type: String, trim: true, maxlength: 120 },
    toolName: { type: String, required: true, trim: true, maxlength: 120 },
    args: { type: Schema.Types.Mixed, required: true },
    summary: { type: String, required: true, trim: true, maxlength: 4000 },
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Completed', 'Failed', 'Cancelled', 'Expired'],
      default: 'Pending',
      index: true,
    },
    expiresAt: { type: Date, required: true, index: true },
    processingAt: { type: Date },
    completedAt: { type: Date },
    errorMessage: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

aiPendingActionSchema.index({ userId: 1, status: 1 });

const AiPendingAction: Model<IAiPendingAction> =
  mongoose.models.AiPendingAction ||
  mongoose.model<IAiPendingAction>('AiPendingAction', aiPendingActionSchema);

export default AiPendingAction;
