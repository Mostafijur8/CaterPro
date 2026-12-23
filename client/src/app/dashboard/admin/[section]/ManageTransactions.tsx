'use client';

import { useEffect, useMemo, useState } from 'react';
import StatusBadge from '@/app/components/dashboard/StatusBadge';

interface PaymentRecord {
  _id: string;
  amount: number;
  paymentMethod: string;
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  transactionId: string;
  gatewayTransactionId?: string;
  paidAt?: string;
  createdAt: string;
  customerId?: { name: string; email: string };
  managerId?: { name: string; email: string };
  bookingId?: { _id?: string; eventType: string; bookingStatus: string; packageSnapshot?: { name: string } };
}

interface BookingRecord {
  _id: string;
  bookingStatus: string;
  paymentStatus: string;
  totalAmount: number;
  customerId?: { name: string };
  managerId?: { name: string };
  packageSnapshot?: { name: string };
}

export default function ManageTransactions() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [pendingCompleted, setPendingCompleted] = useState<BookingRecord[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<PaymentRecord | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const paymentParams = new URLSearchParams({ limit: '100' });
      const [paymentResult, bookingResult, paidResult] = await Promise.all([
        fetch(`/api/payments?${paymentParams.toString()}`, { credentials: 'include', cache: 'no-store' }),
        fetch('/api/bookings/manager?status=Completed&limit=100', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/payments?status=Paid&limit=100', { credentials: 'include', cache: 'no-store' }),
      ]);
      const [paymentsJson, bookingsJson, paidJson] = await Promise.all([
        paymentResult.json(), bookingResult.json(), paidResult.json(),
      ]);
      if (!paymentResult.ok || !paymentsJson.success) throw new Error(paymentsJson.message || 'Could not load transactions');
      setPayments(paymentsJson.data);

      const paidBookingIds = new Set(
        paidJson.success
          ? paidJson.data.map((payment: PaymentRecord) => String(payment.bookingId?._id || ''))
          : [],
      );
      setPendingCompleted(
        bookingsJson.success
          ? bookingsJson.data.filter((booking: BookingRecord & { _id: string }) =>
              booking.paymentStatus !== 'Paid' && !paidBookingIds.has(booking._id),
            )
          : [],
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const totals = payments.reduce(
    (summary, payment) => {
      summary[payment.paymentStatus] = (summary[payment.paymentStatus] || 0) + payment.amount;
      return summary;
    },
    { Paid: 0, Pending: 0, Failed: 0, Refunded: 0 } as Record<string, number>,
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      if (status && payment.paymentStatus !== status) return false;
      if (!term) return true;
      return `${payment.transactionId} ${payment.customerId?.name || ''} ${payment.customerId?.email || ''} ${payment.managerId?.name || ''} ${payment.paymentMethod}`
        .toLowerCase()
        .includes(term);
    });
  }, [payments, status, search]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage Transactions</h2>
      </section>

      <div className="grid gap-3 sm:grid-cols-4">
        {(['Paid', 'Pending', 'Failed', 'Refunded'] as const).map((item) => (
          <button key={item} type="button" onClick={() => setStatus(status === item ? '' : item)} className={`rounded-2xl border p-4 text-left ${status === item ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'}`}>
            <p className="text-xs text-gray-500">{item}</p>
            <p className="mt-1 text-xl font-bold text-gray-900">৳{(totals[item] || 0).toLocaleString('en-BD')}</p>
          </button>
        ))}
      </div>

      {pendingCompleted.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h3 className="font-bold text-amber-900">Completed bookings awaiting payment</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {pendingCompleted.slice(0, 6).map((booking) => (
              <div key={booking._id} className="rounded-xl border border-amber-200 bg-white p-3 text-sm">
                <p className="font-semibold text-gray-900">{booking.packageSnapshot?.name || 'Catering booking'}</p>
                <p className="mt-1 text-gray-500">{booking.customerId?.name} · ৳{booking.totalAmount.toLocaleString('en-BD')}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">All Transactions</h3>
            <p className="text-sm text-gray-500">{filtered.length} of {payments.length} transactions{status ? ` · ${status}` : ''}</p>
          </div>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer, transaction..."
            className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-64"
          />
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
            <p className="mt-1 text-sm text-gray-500">Payments will appear here once customers start paying.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-gray-700">No transactions match your filters</p>
            <p className="mt-1 text-sm text-gray-500">Try changing or clearing the applied filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Manager</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Details</th></tr></thead>
              <tbody className="divide-y divide-gray-100">{filtered.map((payment) => (
                <tr key={payment._id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-4"><p className="font-semibold">{payment.customerId?.name || 'Unknown'}</p><p className="text-xs text-gray-400">{payment.customerId?.email}</p></td>
                  <td className="px-5 py-4 text-gray-600">{payment.managerId?.name || 'Unknown'}</td>
                  <td className="px-5 py-4 font-semibold">৳{payment.amount.toLocaleString('en-BD')}</td>
                  <td className="px-5 py-4 text-gray-600">{payment.paymentMethod}</td>
                  <td className="px-5 py-4"><StatusBadge status={payment.paymentStatus} /></td>
                  <td className="px-5 py-4 text-right"><button type="button" onClick={() => setDetails(payment)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">View</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      {details && (
        <div className="fixed inset-0 z-50 flex justify-end bg-gray-950/40" role="dialog" aria-modal="true">
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex justify-between"><h3 className="text-xl font-bold">Transaction Details</h3><button type="button" onClick={() => setDetails(null)} className="text-sm font-semibold text-gray-500">Close</button></div>
            <div className="mt-6 space-y-3 rounded-xl border p-4 text-sm">
              <p><span className="text-gray-500">Transaction ID:</span> <b className="ml-2">{details.transactionId}</b></p>
              {details.gatewayTransactionId && <p><span className="text-gray-500">Gateway ID:</span> <b className="ml-2">{details.gatewayTransactionId}</b></p>}
              <p><span className="text-gray-500">Customer:</span> <b className="ml-2">{details.customerId?.name}</b></p>
              <p><span className="text-gray-500">Manager:</span> <b className="ml-2">{details.managerId?.name}</b></p>
              <p><span className="text-gray-500">Amount:</span> <b className="ml-2">৳{details.amount.toLocaleString('en-BD')}</b></p>
              <p><span className="text-gray-500">Method:</span> <b className="ml-2">{details.paymentMethod}</b></p>
              <p><span className="text-gray-500">Status:</span> <b className="ml-2">{details.paymentStatus}</b></p>
              {details.paidAt && <p><span className="text-gray-500">Paid at:</span> <b className="ml-2">{new Date(details.paidAt).toLocaleString('en-BD')}</b></p>}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
