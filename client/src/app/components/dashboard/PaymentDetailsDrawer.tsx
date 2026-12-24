'use client';

import type { ReactNode } from 'react';
import StatusBadge from './StatusBadge';
import {
  formatCurrency,
  getPaymentBooking,
  getPaymentStatus,
  getPersonSummary,
  type PaymentRecord,
} from '@/app/lib/payment-api';

function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-BD');
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 px-3.5 py-3 sm:grid-cols-[9rem_1fr] sm:px-4">
      <dt className="text-xs font-medium text-gray-500 sm:text-sm">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-gray-800">{children}</dd>
    </div>
  );
}

interface PaymentDetailsDrawerProps {
  payment: PaymentRecord | null;
  onClose: () => void;
}

export default function PaymentDetailsDrawer({ payment, onClose }: PaymentDetailsDrawerProps) {
  if (!payment) return null;

  const customer = getPersonSummary(payment.customerId);
  const manager = getPersonSummary(payment.managerId);
  const booking = getPaymentBooking(payment.bookingId);
  const status = getPaymentStatus(payment);
  const currency = payment.currency || 'BDT';
  const packageName =
    booking?.packageSnapshot?.name || booking?.eventType || 'Catering booking';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-gray-950/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-details-title"
    >
      <aside className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white p-4 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">
              Payment Details
            </p>
            <h3
              id="payment-details-title"
              className="mt-0.5 break-words text-lg font-bold text-gray-900 sm:text-xl"
            >
              {packageName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            Close
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500">Amount</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {formatCurrency(payment.amount, currency)}
              </p>
            </div>
            <StatusBadge status={status} />
          </div>
          <div className="mt-3 border-t border-orange-100 pt-3">
            <p className="text-xs text-gray-500">Transaction ID</p>
            <p className="mt-1 break-all font-mono text-xs font-semibold text-gray-800 sm:text-sm">
              {payment.transactionId}
            </p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
          {booking && (
            <DetailRow label="Booking">
              <p>{packageName}</p>
              {booking.eventType && booking.eventType !== packageName && (
                <p className="mt-0.5 text-xs font-normal text-gray-500">{booking.eventType}</p>
              )}
              {booking.eventDate && (
                <p className="mt-0.5 text-xs font-normal text-gray-500">
                  Event: {formatDateTime(booking.eventDate)}
                </p>
              )}
            </DetailRow>
          )}
          {customer && (
            <DetailRow label="Customer">
              <p>{customer.name || 'Unknown customer'}</p>
              {customer.email && (
                <p className="mt-0.5 break-all text-xs font-normal text-gray-500">{customer.email}</p>
              )}
              {customer.phone && (
                <p className="mt-0.5 text-xs font-normal text-gray-500">{customer.phone}</p>
              )}
            </DetailRow>
          )}
          {manager && (
            <DetailRow label="Manager">
              <p>{manager.name || 'Unknown manager'}</p>
              {manager.email && (
                <p className="mt-0.5 break-all text-xs font-normal text-gray-500">{manager.email}</p>
              )}
            </DetailRow>
          )}
          <DetailRow label="Method">{payment.paymentMethod || 'SSLCommerz'}</DetailRow>
          <DetailRow label="Status">
            <StatusBadge status={status} />
          </DetailRow>
          {payment.gatewayTransactionId && (
            <DetailRow label="Gateway ID">
              <span className="break-all font-mono text-xs">{payment.gatewayTransactionId}</span>
            </DetailRow>
          )}
          <DetailRow label="Created">{formatDateTime(payment.createdAt)}</DetailRow>
          {payment.paidAt && <DetailRow label="Paid at">{formatDateTime(payment.paidAt)}</DetailRow>}
        </dl>
      </aside>
    </div>
  );
}
