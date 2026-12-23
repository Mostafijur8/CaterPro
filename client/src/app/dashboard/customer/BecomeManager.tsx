'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { authorizedFetch } from '@/app/lib/authorized-fetch';

interface Application {
  status: 'Pending' | 'Approved' | 'Rejected';
  businessName: string;
  phone: string;
  address: string;
  description: string;
}

export default function BecomeManager() {
  const [open, setOpen] = useState(false);
  const [application, setApplication] = useState<Application | null>(null);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void authorizedFetch('/api/manager-applications/mine', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (result.success) {
          setRole(result.data.role);
          setApplication(result.data.application);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await authorizedFetch('/api/manager-applications', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: form.get('businessName'),
          phone: form.get('phone'),
          address: form.get('address'),
          description: form.get('description'),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Application failed');
      setApplication(result.data);
      setNotice('Your application was submitted successfully.');
      setOpen(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Application failed');
    }
  };

  if (loading) return null;
  if (role === 'MANAGER' || role === 'CATERING_MANAGER') return null;

  return (
    <section className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
      {application?.status === 'Pending' ? (
        <p className="text-sm font-semibold text-orange-800">
          Your catering manager application is pending admin approval.
        </p>
      ) : application?.status === 'Rejected' ? (
        <p className="text-sm font-semibold text-red-700">
          Your previous application was rejected. You may submit again.
        </p>
      ) : null}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {notice && <p className="mt-2 text-sm text-emerald-700">{notice}</p>}
      {application?.status !== 'Pending' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Apply to Become a Catering Manager
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4">
          <form onSubmit={submit} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">Catering Manager Application</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Business Name
                <input
                  name="businessName"
                  required
                  minLength={2}
                  maxLength={120}
                  className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-3"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Phone
                <input
                  name="phone"
                  required
                  minLength={7}
                  maxLength={24}
                  className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-3"
                />
              </label>
            </div>
            <label className="mt-4 block text-sm font-medium text-gray-700">
              Address
              <input
                name="address"
                required
                minLength={2}
                maxLength={200}
                className="mt-1 h-10 w-full rounded-lg border border-gray-200 px-3"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-gray-700">
              Description
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2"
              />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Submit Application
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
