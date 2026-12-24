import { AppError } from './http.js';

/**
 * Single source of truth for booking/payment totals.
 * Always uses server-side values (database package price × guest count).
 */
export function calculateBookingTotal(pricePerPerson: number, guestCount: number): number {
  const unitPrice = Number(pricePerPerson);
  const guests = Number(guestCount);

  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw new AppError(400, 'Invalid package price');
  }

  if (!Number.isInteger(guests) || guests < 1) {
    throw new AppError(400, 'Guest count must be at least 1');
  }

  return Math.round(unitPrice * guests * 100) / 100;
}
