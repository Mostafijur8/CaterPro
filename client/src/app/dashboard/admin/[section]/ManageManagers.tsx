'use client';

import { type FormEvent, useEffect, useState } from 'react';
import DashboardIcon from '@/app/components/dashboard/icons';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

interface ManagerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: string;
  isActive?: boolean;
  createdAt?: string;
}

interface ManagerDetails extends ManagerUser {
  stats?: {
    managedPackages?: number;
    activePackages?: number;
    managedBookings?: number;
    bookingsByStatus?: Record<string, number>;
  };
  packages?: Array<{
    id: string;
    name: string;
    category: string;
    pricePerPerson: number;
    isActive: boolean;
  }>;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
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
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success) {
    throw new Error((result as ApiResponse<T> & { message?: string } | null)?.message || 'Request failed');
  }

  return result;
}

export default function ManageManagers() {
  const confirm = useConfirm();
  const [managers, setManagers] = useState<ManagerUser[]>([]);
  const [customers, setCustomers] = useState<ManagerUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [details, setDetails] = useState<ManagerDetails | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [applications, setApplications] = useState<Array<{
    id: string;
    name: string;
    email: string;
    application: {
      status: 'Pending' | 'Approved' | 'Rejected';
      businessName: string;
      phone: string;
      address: string;
      description: string;
      submittedAt: string;
    };
  }>>([]);

  useEffect(() => {
    void loadManagers();
    void apiRequest< typeof applications>( '/api/admin/manager-applications')
      .then((result) => setApplications(result.data))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Failed to load applications'));
  }, []);

  const loadManagers = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await apiRequest<ManagerUser[]>(
        `/api/admin/users?role=MANAGER&limit=100&search=${encodeURIComponent(search)}`,
      );
      setManagers(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load managers');
    } finally {
      setLoading(false);
    }
  };

  const openAddManager = async () => {
    setAddOpen(true);
    setError('');

    try {
      const result = await apiRequest<ManagerUser[]>(
        '/api/admin/users?role=CUSTOMER&limit=100',
      );
      setCustomers(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load customers');
    }
  };

  const promoteCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCustomer) return;
    const target = customers.find((customer) => customer.id === selectedCustomer);
    const confirmed = await confirm({
      title: 'Authorize catering manager?',
      message: `${target?.name || 'This customer'} will be promoted to Catering Manager.`,
      confirmLabel: 'Authorize',
    });
    if (!confirmed) return;

    setBusyId(selectedCustomer);
    setError('');
    setNotice('');

    try {
      await apiRequest<ManagerUser>(`/api/admin/users/${selectedCustomer}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: 'MANAGER' }),
      });
      setNotice('Customer has been authorized as a catering manager.');
      setAddOpen(false);
      setSelectedCustomer('');
      await loadManagers();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to authorize manager');
    } finally {
      setBusyId('');
    }
  };

  const toggleStatus = async (manager: ManagerUser) => {
    const nextStatus = manager.isActive === false ? true : false;
    const confirmed = await confirm({
      title: nextStatus ? 'Activate manager account?' : 'Deactivate manager account?',
      message: nextStatus
        ? `${manager.name} will be able to access the manager dashboard again.`
        : `${manager.name} will lose access to the manager dashboard.`,
      confirmLabel: nextStatus ? 'Activate' : 'Deactivate',
      tone: nextStatus ? 'default' : 'danger',
    });
    if (!confirmed) return;

    setBusyId(manager.id);
    setError('');
    setNotice('');

    try {
      await apiRequest<ManagerUser>(`/api/admin/users/${manager.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      setNotice(`Manager ${nextStatus ? 'activated' : 'deactivated'} successfully.`);
      await loadManagers();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to update manager');
    } finally {
      setBusyId('');
    }
  };

  const viewDetails = async (manager: ManagerUser) => {
    setBusyId(manager.id);
    setError('');

    try {
      const result = await apiRequest<ManagerDetails>(`/api/admin/users/${manager.id}`);
      setDetails(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load manager details');
    } finally {
      setBusyId('');
    }
  };

  const reviewApplication = async (id: string, action: 'approve' | 'reject') => {
    const application = applications.find((item) => item.id === id);
    const confirmed = await confirm({
      title: action === 'approve' ? 'Approve manager application?' : 'Reject manager application?',
      message: `${application?.name || 'This applicant'}'s request will be ${action === 'approve' ? 'approved and their role changed to manager' : 'rejected'}.`,
      confirmLabel: action === 'approve' ? 'Approve' : 'Reject',
      tone: action === 'approve' ? 'default' : 'danger',
    });
    if (!confirmed) return;

    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await apiRequest<ManagerUser>(`/api/admin/manager-applications/${id}/review?action=${action}`, {
        method: 'PATCH',
      });
      setNotice(`Manager application ${action === 'approve' ? 'approved' : 'rejected'} successfully.`);
      await Promise.all([
        loadManagers(),
        apiRequest< typeof applications>('/api/admin/manager-applications')
          .then((result) => setApplications(result.data)),
      ]);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to review application');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage Catering Managers</h2>
          <p className="mt-2 text-sm text-orange-50">Authorize managers and control account access.</p>
        </div>
        <button
          type="button"
          onClick={openAddManager}
          className="inline-flex w-fit items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-orange-700 shadow-sm"
        >
          <span className="text-lg leading-none">+</span>
          Add / Authorize Manager
        </button>
      </section>

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}
        >
          {error || notice}
        </div>
      )}

      {applications.some((item) => item.application.status === 'Pending') && (
        <section className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <h3 className="text-lg font-bold text-gray-900">Pending Manager Applications</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {applications.filter((item) => item.application.status === 'Pending').map((item) => (
              <div key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{item.application.businessName}</p>
                  <p className="text-sm text-gray-500">{item.name} · {item.email}</p>
                  <p className="mt-1 text-xs text-gray-400">{item.application.phone} · {item.application.address}</p>
                  <p className="mt-2 max-w-2xl text-sm text-gray-600">{item.application.description}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={busyId === item.id} onClick={() => void reviewApplication(item.id, 'approve')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Approve</button>
                  <button type="button" disabled={busyId === item.id} onClick={() => void reviewApplication(item.id, 'reject')} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Registered Managers</h3>
            <p className="text-sm text-gray-500">{managers.length} manager accounts</p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void loadManagers();
            }}
            className="flex gap-2"
          >
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email..."
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-64"
            />
            <button type="submit" className="rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700">
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading managers...</p>
        ) : managers.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="users" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No catering managers found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Manager</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {managers.map((manager) => {
                  const active = manager.isActive !== false;
                  return (
                    <tr key={manager.id} className="hover:bg-gray-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">{manager.name}</p>
                        <p className="mt-0.5 text-xs text-gray-400">{manager.email}</p>
                      </td>
                      <td className="px-5 py-4 text-gray-600">{manager.phone || 'Not provided'}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={active ? 'Active' : 'Deactivated'} />
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {manager.createdAt
                          ? new Date(manager.createdAt).toLocaleDateString('en-BD', {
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
                            onClick={() => void viewDetails(manager)}
                            disabled={busyId === manager.id}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleStatus(manager)}
                            disabled={busyId === manager.id}
                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${active ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                          >
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={promoteCustomer} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">Authorize a Catering Manager</h3>
            <p className="mt-1 text-sm text-gray-500">Select a registered customer to promote.</p>
            <select
              value={selectedCustomer}
              onChange={(event) => setSelectedCustomer(event.target.value)}
              className="mt-5 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm"
              required
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.email}
                </option>
              ))}
            </select>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600">
                Cancel
              </button>
              <button type="submit" disabled={!selectedCustomer || busyId !== ''} className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                Authorize
              </button>
            </div>
          </form>
        </div>
      )}

      {details && (
        <div className="fixed inset-0 z-50 flex justify-end bg-gray-950/40" role="dialog" aria-modal="true">
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{details.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{details.email}</p>
              </div>
              <button type="button" onClick={() => setDetails(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500">
                Close
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Packages</p><p className="mt-1 text-xl font-bold">{details.stats?.managedPackages ?? 0}</p></div>
              <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Active</p><p className="mt-1 text-xl font-bold">{details.stats?.activePackages ?? 0}</p></div>
              <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Bookings</p><p className="mt-1 text-xl font-bold">{details.stats?.managedBookings ?? 0}</p></div>
            </div>

            <div className="mt-6 rounded-xl border p-4 text-sm">
              <p><span className="text-gray-500">Phone:</span> <span className="ml-2 font-medium">{details.phone || 'Not provided'}</span></p>
              <p className="mt-2"><span className="text-gray-500">Address:</span> <span className="ml-2 font-medium">{details.address || 'Not provided'}</span></p>
              <p className="mt-2"><span className="text-gray-500">Status:</span> <span className="ml-2 font-medium">{details.isActive === false ? 'Deactivated' : 'Active'}</span></p>
            </div>

            <h4 className="mt-6 font-bold text-gray-900">Associated Packages</h4>
            <div className="mt-3 space-y-2">
              {(details.packages ?? []).length === 0 ? (
                <p className="rounded-xl border p-4 text-sm text-gray-500">No packages associated.</p>
              ) : (
                details.packages?.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-xl border p-4">
                    <div><p className="font-semibold text-gray-900">{item.name}</p><p className="text-xs text-gray-500">{item.category} · ৳{item.pricePerPerson}/person</p></div>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'}`}>{item.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                ))
              )}
            </div>

            <h4 className="mt-6 font-bold text-gray-900">Bookings by Status</h4>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(details.stats?.bookingsByStatus ?? {}).map(([status, count]) => (
                <div key={status} className="rounded-xl border p-3"><p className="text-xs text-gray-500">{status}</p><p className="mt-1 font-bold">{count}</p></div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
