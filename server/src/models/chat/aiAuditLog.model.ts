import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type AiAuditStatus =
  | 'Success'
  | 'Failed'
  | 'Denied'
  | 'PendingConfirmation'
  | 'ConfirmedSuccess'
  | 'ConfirmedFailed'
  | 'Cancelled'
  | 'Expired';

export type AiAuditActionType = 'read' | 'mutation' | 'system';

export interface IAiAuditLog extends Document {
  userId: Types.ObjectId;
  role: string;
  conversationId?: string;
  toolName: string;
  actionType: AiAuditActionType;
  status: AiAuditStatus;
  confirmationId?: string;
  entityType?: string;
  entityId?: string;
  args?: unknown;
  summary?: string;
  errorMessage?: string;
  durationMs?: number;
  createdAt: Date;
}

const aiAuditLogSchema = new Schema<IAiAuditLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    conversationId: { type: String, trim: true, maxlength: 120 },
    toolName: { type: String, required: true, trim: true, maxlength: 120, index: true },
    actionType: {
      type: String,
      enum: ['read', 'mutation', 'system'],
      required: true,
    },
    status: {
      type: String,
      enum: [
        'Success',
        'Failed',
        'Denied',
        'PendingConfirmation',
        'ConfirmedSuccess',
        'ConfirmedFailed',
        'Cancelled',
        'Expired',
      ],
      required: true,
      index: true,
    },
    confirmationId: { type: String, trim: true, maxlength: 100, index: true },
    entityType: { type: String, trim: true, maxlength: 60 },
    entityId: { type: String, trim: true, maxlength: 120 },
    args: { type: Schema.Types.Mixed },
    summary: { type: String, trim: true, maxlength: 4000 },
    errorMessage: { type: String, trim: true, maxlength: 2000 },
    durationMs: { type: Number, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

aiAuditLogSchema.index({ createdAt: -1 });
aiAuditLogSchema.index({ userId: 1, createdAt: -1 });

const AiAuditLog: Model<IAiAuditLog> =
  mongoose.models.AiAuditLog ||
  mongoose.model<IAiAuditLog>('AiAuditLog', aiAuditLogSchema);

export default AiAuditLog;
