'use client';

import { useEffect, useMemo, useState } from 'react';
import StatusBadge from '@/app/components/dashboard/StatusBadge';

interface PaymentRecord {
  _id: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  transactionId: string;
  gatewayTransactionId?: string;
  paidAt?: string;
  createdAt: string;
  bookingId?: { eventType: string; eventDate: string; packageSnapshot?: { name: string } };
  managerId?: { name: string; email: string };
}

export default function CustomerPayments() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    void fetch('/api/payments/history?limit=100', { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Could not load payments');
        setPayments(result.data);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load payments'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (statusFilter && payment.paymentStatus !== statusFilter) return false;
      if (!term) return true;
      return `${payment.transactionId} ${payment.bookingId?.packageSnapshot?.name || ''} ${payment.managerId?.name || ''} ${payment.paymentMethod}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, statusFilter, search]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Payment History</h2>
      </section>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Payment History</h3>
            <p className="text-sm text-gray-500">{filtered.length} transactions</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search package or transaction..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-56"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
            >
              <option value="">All statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
            {(search || statusFilter) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setStatusFilter(''); }}
                className="h-10 rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Clear Filters
              </button>
            )}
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
            <p className="font-semibold text-gray-700">No payment records found</p>
            <p className="mt-1 text-sm text-gray-500">Completed payments will appear here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No payments match your filters</p>
            <p className="mt-1 text-sm text-gray-500">Try changing or clearing the applied filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr><th className="px-5 py-3">Package / Event</th><th className="px-5 py-3">Manager</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((payment) => (
                  <tr key={payment._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4"><p className="font-semibold text-gray-900">{payment.bookingId?.packageSnapshot?.name || payment.bookingId?.eventType || 'Catering booking'}</p><p className="mt-0.5 text-xs text-gray-400">#{payment.transactionId}</p></td>
                    <td className="px-5 py-4 text-gray-600">{payment.managerId?.name || 'Unknown'}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">৳{payment.amount.toLocaleString('en-BD')}</td>
                    <td className="px-5 py-4 text-gray-600">{payment.paymentMethod}</td>
                    <td className="px-5 py-4"><StatusBadge status={payment.paymentStatus} /></td>
                    <td className="px-5 py-4 text-right"><button type="button" onClick={() => setDetails(payment)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {details && (
        <div className="fixed inset-0 z-50 flex justify-end bg-gray-950/40" role="dialog" aria-modal="true">
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between"><h3 className="text-xl font-bold text-gray-900">Transaction Details</h3><button type="button" onClick={() => setDetails(null)} className="text-sm font-semibold text-gray-500">Close</button></div>
            <div className="mt-6 space-y-3 rounded-xl border p-4 text-sm">
              <p><span className="text-gray-500">Transaction ID:</span> <b className="ml-2">{details.transactionId}</b></p>
              {details.gatewayTransactionId && <p><span className="text-gray-500">Gateway ID:</span> <b className="ml-2">{details.gatewayTransactionId}</b></p>}
              <p><span className="text-gray-500">Amount:</span> <b className="ml-2">৳{details.amount.toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Method:</span> <b className="ml-2">{details.paymentMethod}</b></p>
              <p><span className="text-gray-500">Status:</span> <b className="ml-2">{details.paymentStatus}</b></p>
              <p><span className="text-gray-500">Created:</span> <b className="ml-2">{new Date(details.createdAt).toLocaleString('en-BD')}</b></p>
              {details.paidAt && <p><span className="text-gray-500">Paid at:</span> <b className="ml-2">{new Date(details.paidAt).toLocaleString('en-BD')}</b></p>}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
