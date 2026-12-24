import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type BookingStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';
export type BookingPaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Rejected',
  'Cancelled',
  'Completed',
];

export const BOOKING_PAYMENT_STATUSES: BookingPaymentStatus[] = [
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
];

export const PAYABLE_BOOKING_STATUSES: BookingStatus[] = ['Confirmed', 'Completed'];

export function isPayableBookingStatus(status?: string | null): boolean {
  return status === 'Confirmed' || status === 'Completed';
}

/**
 * A booking is "Awaiting Payment" once it is confirmed (or completed) but no
 * successful/refunded payment exists for it yet. Pending, rejected and
 * cancelled bookings cannot be paid.
 */
export function isAwaitingPayment(booking: {
  bookingStatus?: string | null;
  paymentStatus?: string | null;
}): boolean {
  return (
    isPayableBookingStatus(booking.bookingStatus) &&
    booking.paymentStatus !== 'Paid' &&
    booking.paymentStatus !== 'Refunded'
  );
}

export interface IPackageSnapshot {
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
}

export interface IBooking extends Document {
  customerId: Types.ObjectId;
  managerId: Types.ObjectId;
  packageId: Types.ObjectId;
  packageSnapshot: IPackageSnapshot;
  eventType: string;
  eventDate: Date;
  eventLocation: string;
  guestCount: number;
  specialRequirements: string;
  pricePerPerson: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  awaitingPayment: boolean;
  isSuspicious: boolean;
  adminNotes: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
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
    packageId: {
      type: Schema.Types.ObjectId,
      ref: 'Package',
      required: [true, 'Package is required'],
      index: true,
    },
    packageSnapshot: {
      name: { type: String, required: true },
      description: { type: String, required: true },
      category: { type: String, required: true },
      pricePerPerson: { type: Number, required: true },
      minGuests: { type: Number, required: true },
      images: { type: [String], default: [] },
    },
    eventType: {
      type: String,
      required: [true, 'Event type is required'],
      trim: true,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    eventLocation: {
      type: String,
      required: [true, 'Event location is required'],
      trim: true,
    },
    guestCount: {
      type: Number,
      required: [true, 'Guest count is required'],
      min: [1, 'Guest count must be at least 1'],
    },
    specialRequirements: {
      type: String,
      default: '',
      trim: true,
    },
    pricePerPerson: {
      type: Number,
      required: true,
      min: [0, 'Price per person cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [0, 'Total amount cannot be negative'],
    },
    bookingStatus: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: BOOKING_PAYMENT_STATUSES,
      default: 'Pending',
    },
    isSuspicious: {
      type: Boolean,
      default: false,
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
  },
);

// Computed flag for "Awaiting Payment": confirmed/completed booking with no settled payment.
bookingSchema.virtual('awaitingPayment').get(function (this: IBooking) {
  return isAwaitingPayment(this);
});

bookingSchema.set('toJSON', { virtuals: true });
bookingSchema.set('toObject', { virtuals: true });

bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ managerId: 1, bookingStatus: 1 });
bookingSchema.index({ managerId: 1, createdAt: -1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ customerId: 1, packageId: 1, bookingStatus: 1 });
bookingSchema.index({ bookingStatus: 1, paymentStatus: 1 });

const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>('Booking', bookingSchema);

export default Booking;
