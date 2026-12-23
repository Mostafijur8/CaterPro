'use client';

import { useEffect, useState } from 'react';
import DashboardIcon from '@/app/components/dashboard/icons';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'CUSTOMER';
  isActive?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface CustomerDetails extends CustomerUser {
  stats?: {
    bookingsAsCustomer?: number;
    successfulPayments?: number;
    totalPaid?: number;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

const API_URL = '';

async function apiRequest<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
    headers: {
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  const result = (await response.json().catch(() => null)) as
    | (ApiResponse<T> & { message?: string })
    | null;

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || 'Request failed');
  }

  return result;
}

export default function ManageCustomers() {
  const confirm = useConfirm();
  const [customers, setCustomers] = useState<CustomerUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [details, setDetails] = useState<CustomerDetails | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await apiRequest<CustomerUser[]>(
        `/api/admin/users?role=CUSTOMER&limit=100&search=${encodeURIComponent(search)}`,
      );
      setCustomers(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, []);

  const changeRole = async (customer: CustomerUser, role: 'ADMIN' | 'MANAGER') => {
    const confirmed = await confirm({
      title: 'Change customer role?',
      message: `${customer.name} will be changed to ${role === 'ADMIN' ? 'an Admin' : 'a Catering Manager'}.`,
      confirmLabel: 'Change role',
    });
    if (!confirmed) return;

    setBusyId(customer.id);
    setError('');
    setNotice('');

    try {
      await apiRequest<CustomerUser>(`/api/admin/users/${customer.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setNotice(
        `${customer.name} has been changed to ${role === 'ADMIN' ? 'an Admin' : 'a Catering Manager'}.`,
      );
      await loadCustomers();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to change customer role');
    } finally {
      setBusyId('');
    }
  };

  const viewDetails = async (customer: CustomerUser) => {
    setBusyId(customer.id);
    setError('');

    try {
      const result = await apiRequest<CustomerDetails>(`/api/admin/users/${customer.id}`);
      setDetails(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load customer details');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage Customers</h2>
        <p className="mt-2 text-sm text-orange-50">
          Search customer accounts and assign an Admin or Manager role.
        </p>
      </section>

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm ${
            error
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {error || notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Registered Customers</h3>
            <p className="text-sm text-gray-500">{customers.length} customer accounts</p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void loadCustomers();
            }}
            className="flex gap-2"
          >
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or email..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-64"
            />
            <button type="submit" className="rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700">
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading customers...</p>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="users" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No customers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">{customer.name}</p>
                      <p className="mt-0.5 text-xs text-gray-400">{customer.email}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {customer.phone || 'Not provided'}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={customer.isActive === false ? 'Deactivated' : 'Active'} />
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {customer.createdAt
                        ? new Date(customer.createdAt).toLocaleDateString('en-BD', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : 'Unknown'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void viewDetails(customer)}
                          disabled={busyId === customer.id}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          Details
                        </button>
                        <select
                          aria-label={`Change role for ${customer.name}`}
                          value=""
                          onChange={(event) => {
                            if (event.target.value === 'ADMIN' || event.target.value === 'MANAGER') {
                              void changeRole(customer, event.target.value);
                            }
                          }}
                          disabled={busyId === customer.id}
                          className="rounded-lg border border-orange-200 bg-white px-2 py-2 text-xs font-semibold text-orange-700"
                        >
                          <option value="">Change role</option>
                          <option value="MANAGER">Make Manager</option>
                          <option value="ADMIN">Make Admin</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {details && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-gray-950/40"
          role="dialog"
          aria-modal="true"
        >
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{details.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{details.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetails(null)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border p-4">
                <p className="text-xs text-gray-500">Bookings</p>
                <p className="mt-1 text-xl font-bold">
                  {details.stats?.bookingsAsCustomer ?? 0}
                </p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-gray-500">Paid Transactions</p>
                <p className="mt-1 text-xl font-bold">
                  {details.stats?.successfulPayments ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 rounded-xl border p-4 text-sm">
              <p>
                <span className="text-gray-500">Phone:</span>{' '}
                <span className="ml-2 font-medium">{details.phone || 'Not provided'}</span>
              </p>
              <p>
                <span className="text-gray-500">Address:</span>{' '}
                <span className="ml-2 font-medium">{details.address || 'Not provided'}</span>
              </p>
              <p>
                <span className="text-gray-500">Account status:</span>{' '}
                <span className="ml-2 font-medium">
                  {details.isActive === false ? 'Deactivated' : 'Active'}
                </span>
              </p>
              <p>
                <span className="text-gray-500">Email verified:</span>{' '}
                <span className="ml-2 font-medium">
                  {details.emailVerified ? 'Yes' : 'No'}
                </span>
              </p>
              <p>
                <span className="text-gray-500">Total paid:</span>{' '}
                <span className="ml-2 font-medium">
                  ৳{(details.stats?.totalPaid ?? 0).toLocaleString('en-BD')}
                </span>
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
