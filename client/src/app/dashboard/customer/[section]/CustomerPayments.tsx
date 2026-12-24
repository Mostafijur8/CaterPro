'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardIcon from '@/app/components/dashboard/icons';
import PaymentDetailsDrawer from '@/app/components/dashboard/PaymentDetailsDrawer';
import PaymentFeedback from '@/app/components/dashboard/PaymentFeedback';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import {
  formatCurrency,
  getPaymentBooking,
  getPaymentHistory,
  getPaymentStatus,
  getPersonSummary,
  type PaymentRecord,
  type PaymentStatus,
} from '@/app/lib/payment-api';

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-BD');
}

export default function CustomerPayments() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await getPaymentHistory({ limit: 100 });
        if (active) setPayments(data);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load payments');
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

  const refreshPayments = async () => {
    setLoading(true);
    setError('');

    try {
      setPayments(await getPaymentHistory({ limit: 100 }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load payments');
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => {
    const counts: Record<PaymentStatus, number> = {
      Pending: 0,
      Paid: 0,
      Failed: 0,
      Refunded: 0,
    };
    let paidAmount = 0;

    for (const payment of payments) {
      const status = getPaymentStatus(payment);
      counts[status] = (counts[status] || 0) + 1;
      if (status === 'Paid') paidAmount += payment.amount;
    }

    return { counts, paidAmount };
  }, [payments]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const status = getPaymentStatus(payment);
      if (statusFilter && status !== statusFilter) return false;
      if (!term) return true;

      const booking = getPaymentBooking(payment);
      const manager = getPersonSummary(payment.managerId);

      return `${payment.transactionId} ${payment.gatewayTransactionId || ''} ${
        payment.paymentMethod || ''
      } ${booking?.packageSnapshot?.name || ''} ${booking?.eventType || ''} ${
        manager?.name || ''
      } ${manager?.email || ''}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, statusFilter, search]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Payment History</h2>
        <p className="mt-2 text-sm text-orange-50">
          Review your SSLCommerz transactions, receipts, and payment statuses.
        </p>
      </section>

      <PaymentFeedback />

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refreshPayments()}
            className="w-fit rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-gray-500">Total Paid</p>
          <p className="mt-1.5 break-words text-lg font-bold text-emerald-600 sm:text-xl">
            {formatCurrency(summary.paidAmount)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-gray-500">Paid Transactions</p>
          <p className="mt-1.5 text-lg font-bold text-gray-900 sm:text-xl">
            {summary.counts.Paid}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-gray-500">Pending</p>
          <p className="mt-1.5 text-lg font-bold text-amber-600 sm:text-xl">
            {summary.counts.Pending}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-gray-500">Failed / Refunded</p>
          <p className="mt-1.5 text-lg font-bold text-gray-900 sm:text-xl">
            {summary.counts.Failed + summary.counts.Refunded}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-3 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900 sm:text-lg">Payment History</h3>
              <p className="text-sm text-gray-500">
                {filtered.length} of {payments.length} payments
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refreshPayments()}
                disabled={loading}
                className="h-10 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
              >
                Refresh
              </button>
              {(search || statusFilter) && (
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
              placeholder="Search transaction, package, manager..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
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
          <div className="space-y-3 p-6" aria-label="Loading payments">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-10 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="wallet" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No payment records found</p>
            <p className="mt-1 text-sm text-gray-500">
              Confirmed or completed bookings can be paid from your bookings page.
            </p>
            <Link
              href="/dashboard/customer/bookings"
              className="mt-4 inline-flex rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-700"
            >
              View My Bookings
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No payments match your filters</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing or clearing the applied filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Booking / Event</th>
                    <th className="px-5 py-3">Transaction ID</th>
                    <th className="px-5 py-3">Manager</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((payment) => {
                    const booking = getPaymentBooking(payment);
                    const manager = getPersonSummary(payment.managerId);
                    const status = getPaymentStatus(payment);

                    return (
                      <tr key={payment._id} className="hover:bg-gray-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {booking?.packageSnapshot?.name ||
                              booking?.eventType ||
                              'Catering booking'}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">
                            {formatDate(payment.createdAt)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="break-all font-mono text-xs font-semibold text-gray-700">
                            {payment.transactionId}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-gray-600">{manager?.name || '—'}</td>
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                          {formatCurrency(payment.amount, payment.currency)}
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          {payment.paymentMethod || 'SSLCommerz'}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={status} />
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

            <div className="divide-y divide-gray-100 md:hidden">
              {filtered.map((payment) => {
                const booking = getPaymentBooking(payment);
                const manager = getPersonSummary(payment.managerId);
                const status = getPaymentStatus(payment);

                return (
                  <article key={payment._id} className="min-w-0 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold leading-snug text-gray-900">
                          {booking?.packageSnapshot?.name ||
                            booking?.eventType ||
                            'Catering booking'}
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] text-gray-400">
                          {payment.transactionId}
                        </p>
                      </div>
                      <StatusBadge status={status} className="shrink-0" />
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
                          {manager?.name || '—'}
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
                          {formatDate(payment.createdAt)}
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
