'use client';

import { useEffect, useState } from 'react';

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
        {loading ? <p className="p-6 text-sm text-gray-500">Loading payments...</p> : payments.length === 0 ? <p className="p-10 text-center text-sm text-gray-500">No payment records found.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Package</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Transaction</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{payments.map((payment) => (
              <tr key={payment._id} className="hover:bg-gray-50/70">
                <td className="px-5 py-4"><p className="font-semibold">{payment.customerId?.name}</p><p className="text-xs text-gray-400">{payment.customerId?.email}</p></td>
                <td className="px-5 py-4 text-gray-600">{payment.bookingId?.packageSnapshot?.name || payment.bookingId?.eventType || 'Catering booking'}</td>
                <td className="px-5 py-4 font-semibold">৳{payment.amount.toLocaleString('en-BD')}</td>
                <td className="px-5 py-4 text-gray-600">{payment.paymentMethod}</td>
                <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${payment.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{payment.paymentStatus}</span></td>
                <td className="px-5 py-4 text-xs text-gray-500">{payment.transactionId}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
