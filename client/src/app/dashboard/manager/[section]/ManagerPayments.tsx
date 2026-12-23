'use client';

import { useEffect, useMemo, useState } from 'react';
import StatusBadge from '@/app/components/dashboard/StatusBadge';

interface Payment {
  _id: string;
  amount: number;
  paymentMethod: string;
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  transactionId: string;
  customerId?: { name: string; email: string };
  bookingId?: { eventType: string; eventDate: string; packageSnapshot?: { name: string } };
  createdAt: string;
}

export default function ManagerPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetch('/api/payments?limit=100', { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Could not load payments');
        setPayments(result.data);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load payments'))
      .finally(() => setLoading(false));
  }, []);

  const paid = payments.filter((item) => item.paymentStatus === 'Paid');
  const received = paid.reduce((sum, item) => sum + item.amount, 0);
  const pending = payments.filter((item) => item.paymentStatus === 'Pending').reduce((sum, item) => sum + item.amount, 0);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (statusFilter && payment.paymentStatus !== statusFilter) return false;
      if (!term) return true;
      return `${payment.transactionId} ${payment.customerId?.name || ''} ${payment.customerId?.email || ''} ${payment.bookingId?.packageSnapshot?.name || ''} ${payment.paymentMethod}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, statusFilter, search]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Manager Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Payments & Revenue</h2>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Received Revenue</p><p className="mt-2 text-2xl font-bold text-emerald-600">৳{received.toLocaleString('en-BD')}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Pending Amount</p><p className="mt-2 text-2xl font-bold text-amber-600">৳{pending.toLocaleString('en-BD')}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-sm text-gray-500">Transactions</p><p className="mt-2 text-2xl font-bold text-gray-900">{payments.length}</p></div>
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Transactions</h3>
            <p className="text-sm text-gray-500">{filtered.length} of {payments.length} payments</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or transaction..."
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
            <p className="mt-1 text-sm text-gray-500">Payments from your customers will appear here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No payments match your filters</p>
            <p className="mt-1 text-sm text-gray-500">Try changing or clearing the applied filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Package</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Transaction</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{filtered.map((payment) => (
              <tr key={payment._id} className="hover:bg-gray-50/70">
                <td className="px-5 py-4"><p className="font-semibold">{payment.customerId?.name}</p><p className="text-xs text-gray-400">{payment.customerId?.email}</p></td>
                <td className="px-5 py-4 text-gray-600">{payment.bookingId?.packageSnapshot?.name || payment.bookingId?.eventType || 'Catering booking'}</td>
                <td className="px-5 py-4 font-semibold">৳{payment.amount.toLocaleString('en-BD')}</td>
                <td className="px-5 py-4 text-gray-600">{payment.paymentMethod}</td>
                <td className="px-5 py-4"><StatusBadge status={payment.paymentStatus} /></td>
                <td className="px-5 py-4 text-xs text-gray-500">{payment.transactionId}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
