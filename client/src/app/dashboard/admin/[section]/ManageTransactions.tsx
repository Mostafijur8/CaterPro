'use client';

import { useEffect, useMemo, useState } from 'react';
import PaymentDetailsDrawer from '@/app/components/dashboard/PaymentDetailsDrawer';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import {
  formatCurrency,
  getAwaitingPaymentBookings,
  getPaymentBooking,
  getPaymentStatus,
  getPayments,
  getPersonSummary,
  type BookingPaymentSummary,
  type PaymentRecord,
  type PaymentStatus,
} from '@/app/lib/payment-api';

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = ['Paid', 'Pending', 'Failed', 'Refunded'];

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-BD');
}

function getBookingPerPerson(booking: BookingPaymentSummary) {
  return booking.pricePerPerson ?? booking.packageSnapshot?.pricePerPerson ?? 0;
}

async function fetchTransactionsData() {
  const [payments, awaitingBookings] = await Promise.all([
    getPayments({ limit: 100 }),
    getAwaitingPaymentBookings(100).catch(() => [] as BookingPaymentSummary[]),
  ]);

  return { payments, awaitingBookings };
}

export default function ManageTransactions() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [awaitingBookings, setAwaitingBookings] = useState<BookingPaymentSummary[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await fetchTransactionsData();

        if (!active) return;

        setPayments(data.payments);
        setAwaitingBookings(data.awaitingBookings);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load transactions');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const refreshTransactions = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchTransactionsData();
      setPayments(data.payments);
      setAwaitingBookings(data.awaitingBookings);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load transactions');
    } finally {
      setLoading(false);
    }
  };

  const totals = useMemo(() => {
    const initial: Record<PaymentStatus, { amount: number; count: number }> = {
      Paid: { amount: 0, count: 0 },
      Pending: { amount: 0, count: 0 },
      Failed: { amount: 0, count: 0 },
      Refunded: { amount: 0, count: 0 },
    };

    for (const payment of payments) {
      const paymentStatus = getPaymentStatus(payment);
      const bucket = initial[paymentStatus];
      if (bucket) {
        bucket.amount += payment.amount;
        bucket.count += 1;
      }
    }

    return initial;
  }, [payments]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const paymentStatus = getPaymentStatus(payment);
      if (status && paymentStatus !== status) return false;
      if (!term) return true;

      const customer = getPersonSummary(payment.customerId);
      const manager = getPersonSummary(payment.managerId);
      const booking = getPaymentBooking(payment);

      return `${payment.transactionId} ${payment.gatewayTransactionId || ''} ${
        payment.paymentMethod || ''
      } ${customer?.name || ''} ${customer?.email || ''} ${manager?.name || ''} ${
        manager?.email || ''
      } ${booking?.packageSnapshot?.name || ''} ${booking?.eventType || ''}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, status, search]);

  const clearFilters = () => {
    setSearch('');
    setStatus('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Transaction Monitoring</h2>
        <p className="mt-2 text-sm text-orange-50">
          Monitor SSLCommerz payment activity, failed attempts, and unpaid confirmed or
          completed bookings.
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refreshTransactions()}
            className="w-fit rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {PAYMENT_STATUS_OPTIONS.map((item) => {
          const active = status === item;

          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(active ? '' : item)}
              className={`min-w-0 rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200'
                  : 'border-gray-200 bg-white hover:border-orange-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-gray-500">{item}</p>
                <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-gray-500 ring-1 ring-gray-200">
                  {totals[item].count}
                </span>
              </div>
              <p className="mt-1.5 break-words text-lg font-bold text-gray-900 sm:text-xl">
                {formatCurrency(totals[item].amount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">
                {totals[item].count === 1 ? 'transaction' : 'transactions'}
              </p>
            </button>
          );
        })}
      </div>

      {awaitingBookings.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-900 sm:text-base">
                Unpaid bookings
              </h3>
              <p className="mt-0.5 text-xs text-amber-800/80">
                These confirmed or completed bookings do not have a verified paid transaction yet.
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              {awaitingBookings.length} unpaid
            </span>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {awaitingBookings.slice(0, 9).map((booking) => {
              const customer = getPersonSummary(booking.customerId);
              const manager = getPersonSummary(booking.managerId);

              return (
                <article
                  key={booking._id}
                  className="min-w-0 rounded-xl border border-amber-200 bg-white p-3 text-sm shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold text-gray-900">
                      {booking.packageSnapshot?.name || booking.eventType || 'Catering booking'}
                    </p>
                    <StatusBadge status={booking.paymentStatus || 'Pending'} className="shrink-0" />
                  </div>
                  <p className="mt-1 break-words text-xs text-gray-500">
                    {customer?.name || 'Unknown customer'}
                    {manager?.name ? ` · ${manager.name}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span>{formatDate(booking.eventDate)}</span>
                    <span>{booking.guestCount ?? 0} guests</span>
                    <span>{formatCurrency(getBookingPerPerson(booking))} / person</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-amber-100 pt-2">
                    <span className="text-xs text-gray-500">
                      Payment: {booking.paymentStatus || 'Pending'}
                    </span>
                    <span className="font-bold text-gray-900">
                      {formatCurrency(booking.totalAmount)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
          {awaitingBookings.length > 9 && (
            <p className="mt-3 text-xs text-amber-800">
              Showing 9 of {awaitingBookings.length} unpaid bookings.
            </p>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900 sm:text-lg">All Transactions</h3>
              <p className="text-sm text-gray-500">
                {filtered.length} of {payments.length} transactions
                {status ? ` · ${status}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refreshTransactions()}
                disabled={loading}
                className="h-10 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
              >
                Refresh
              </button>
              {(search || status) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-10 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, manager, transaction..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10"
            />
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-orange-400 sm:w-44"
            >
              <option value="">All statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-6" aria-label="Loading transactions">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-10 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No transactions found</p>
            <p className="mt-1 text-sm text-gray-500">
              Payments will appear here once customers start paying.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No transactions match your filters</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing or clearing the applied filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Manager</th>
                    <th className="px-5 py-3">Package / Event</th>
                    <th className="px-5 py-3">Transaction ID</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((payment) => {
                    const customer = getPersonSummary(payment.customerId);
                    const manager = getPersonSummary(payment.managerId);
                    const booking = getPaymentBooking(payment);
                    const paymentStatus = getPaymentStatus(payment);

                    return (
                      <tr key={payment._id} className="hover:bg-gray-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {customer?.name || 'Unknown customer'}
                          </p>
                          {customer?.email && (
                            <p className="mt-0.5 break-all text-xs text-gray-400">
                              {customer.email}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-gray-700">{manager?.name || 'Unknown manager'}</p>
                          {manager?.email && (
                            <p className="mt-0.5 break-all text-xs text-gray-400">
                              {manager.email}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-700">
                            {booking?.packageSnapshot?.name ||
                              booking?.eventType ||
                              'Catering booking'}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">
                            {formatDate(booking?.eventDate || payment.createdAt)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="break-all font-mono text-xs font-semibold text-gray-700">
                            {payment.transactionId}
                          </p>
                          {payment.gatewayTransactionId && (
                            <p className="mt-0.5 break-all font-mono text-[11px] text-gray-400">
                              {payment.gatewayTransactionId}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                          {formatCurrency(payment.amount, payment.currency)}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {payment.paymentMethod || 'SSLCommerz'}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={paymentStatus} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDetails(payment)}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-gray-100 lg:hidden">
              {filtered.map((payment) => {
                const customer = getPersonSummary(payment.customerId);
                const manager = getPersonSummary(payment.managerId);
                const booking = getPaymentBooking(payment);
                const paymentStatus = getPaymentStatus(payment);

                return (
                  <article key={payment._id} className="min-w-0 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold leading-snug text-gray-900">
                          {customer?.name || 'Unknown customer'}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-gray-500">
                          {booking?.packageSnapshot?.name ||
                            booking?.eventType ||
                            'Catering booking'}
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] text-gray-400">
                          {payment.transactionId}
                        </p>
                      </div>
                      <StatusBadge status={paymentStatus} className="shrink-0" />
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <div className="min-w-0">
                        <dt className="text-gray-400">Amount</dt>
                        <dd className="mt-0.5 font-bold text-gray-900">
                          {formatCurrency(payment.amount, payment.currency)}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Manager</dt>
                        <dd className="mt-0.5 break-words font-medium text-gray-700">
                          {manager?.name || 'Unknown manager'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Method</dt>
                        <dd className="mt-0.5 font-medium text-gray-700">
                          {payment.paymentMethod || 'SSLCommerz'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-400">Date</dt>
                        <dd className="mt-0.5 font-medium text-gray-700">
                          {formatDate(booking?.eventDate || payment.createdAt)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setDetails(payment)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                      >
                        View Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <PaymentDetailsDrawer payment={details} onClose={() => setDetails(null)} />
    </div>
  );
}
