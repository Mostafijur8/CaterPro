'use client';

import { useEffect, useState } from 'react';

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

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Payment History</h2>
      </section>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading payments...</p>
        ) : payments.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">No payment records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr><th className="px-5 py-3">Package / Event</th><th className="px-5 py-3">Manager</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4"><p className="font-semibold text-gray-900">{payment.bookingId?.packageSnapshot?.name || payment.bookingId?.eventType || 'Catering booking'}</p><p className="mt-0.5 text-xs text-gray-400">#{payment.transactionId}</p></td>
                    <td className="px-5 py-4 text-gray-600">{payment.managerId?.name || 'Unknown'}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">৳{payment.amount.toLocaleString('en-BD')}</td>
                    <td className="px-5 py-4 text-gray-600">{payment.paymentMethod}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${payment.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{payment.paymentStatus}</span></td>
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
