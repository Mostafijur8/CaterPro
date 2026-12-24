import crypto from 'node:crypto';
import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Refunded'];

export function generateTransactionId(): string {
  // Kept under SSLCommerz's 30-character tran_id limit while staying unique.
  return `PAY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

export interface IPayment extends Document {
  bookingId: Types.ObjectId;
  customerId: Types.ObjectId;
  managerId: Types.ObjectId;
  transactionId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  gatewayTransactionId?: string;
  gatewayResponse?: Record<string, unknown> | null;
  paidAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking is required'],
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer is required'],
      index: true,
    },
    managerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Manager is required'],
      index: true,
    },
    transactionId: {
      type: String,
      required: [true, 'Transaction ID is required'],
      unique: true,
      trim: true,
      default: generateTransactionId,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'BDT',
      trim: true,
      uppercase: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
      default: 'SSLCommerz',
    },
    gatewayTransactionId: {
      type: String,
      trim: true,
    },
    gatewayResponse: {
      type: Schema.Types.Mixed,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// Backward-compatible API alias: existing CaterPro clients read `paymentStatus`.
// The stored source of truth is `status`.
paymentSchema
  .virtual('paymentStatus')
  .get(function (this: IPayment) {
    return this.status;
  })
  .set(function (this: IPayment, value: PaymentStatus) {
    this.status = value;
  });

paymentSchema.set('toJSON', { virtuals: true });
paymentSchema.set('toObject', { virtuals: true });

paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ bookingId: 1, status: 1 });
paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ managerId: 1, createdAt: -1 });

// A booking can have at most one successful (Paid) payment.
paymentSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'Paid' },
    name: 'unique_paid_payment_per_booking_status',
  },
);

// Only one open (Pending) checkout per booking so concurrent attempts cannot stack up.
paymentSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'Pending' },
    name: 'one_pending_payment_per_booking',
  },
);

const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>('Payment', paymentSchema);

export default Payment;
