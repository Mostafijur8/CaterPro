'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import DashboardIcon from '@/app/components/dashboard/icons';
import ImageInput from '@/app/components/ImageInput';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';
import { useToast } from '@/app/components/ToastProvider';

interface PackageRecord {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems: string[];
  additionalInfo: string;
  isActive: boolean;
  manager?: {
    _id: string;
    name: string;
    email: string;
  };
  rating?: number;
  reviewCount?: number;
  createdAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

const API_URL = '';
const CATEGORIES = ['Wedding', 'Corporate', 'Birthday', 'Outdoor', 'Family'];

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

export default function ManagePackages() {
  const confirm = useConfirm();
  const { toast } = useToast();
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [details, setDetails] = useState<PackageRecord | null>(null);
  const [editing, setEditing] = useState<PackageRecord | null>(null);
  const [formError, setFormError] = useState('');

  const loadPackages = async () => {
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      includeInactive: 'true',
      limit: '100',
      sort: 'default',
    });
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);

    try {
      const result = await apiRequest<PackageRecord[]>(`/api/packages?${params.toString()}`);
      const filtered =
        visibility === 'all'
          ? result.data
          : result.data.filter((item) =>
              visibility === 'active' ? item.isActive : !item.isActive,
            );
      setPackages(filtered);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load packages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPackages();
  }, []);

  const viewDetails = async (item: PackageRecord) => {
    setBusyId(item._id);
    setError('');

    try {
      const result = await apiRequest<PackageRecord>(`/api/packages/${item._id}`);
      setDetails(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load package details');
    } finally {
      setBusyId('');
    }
  };

  const toggleVisibility = async (item: PackageRecord) => {
    const confirmed = await confirm({
      title: item.isActive ? 'Hide this package?' : 'Publish this package?',
      message: item.isActive
        ? `"${item.name}" will be hidden from public listings.`
        : `"${item.name}" will become visible to customers.`,
      confirmLabel: item.isActive ? 'Hide' : 'Publish',
      tone: item.isActive ? 'danger' : 'default',
    });
    if (!confirmed) return;

    setBusyId(item._id);
    setError('');
    setNotice('');

    try {
      const nextActive = !item.isActive;
      const result = await apiRequest<PackageRecord>(`/api/packages/${item._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      setPackages((current) => {
        const updated = current.map((pkg) =>
          pkg._id === item._id
            ? { ...pkg, ...result.data, isActive: nextActive }
            : pkg,
        );

        if (visibility === 'active') {
          return updated.filter((pkg) => pkg.isActive);
        }
        if (visibility === 'inactive') {
          return updated.filter((pkg) => !pkg.isActive);
        }
        return updated;
      });
      setNotice(`Package ${nextActive ? 'published' : 'hidden'} successfully.`);
      toast(`Package ${nextActive ? 'published' : 'hidden'} successfully.`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to update visibility');
      toast(actionError instanceof Error ? actionError.message : 'Failed to update visibility', 'error');
    } finally {
      setBusyId('');
    }
  };

  const removePackage = async (item: PackageRecord) => {
    const confirmed = await confirm({
      title: `Remove "${item.name}"?`,
      message: 'This package will be permanently removed if it has no active bookings.',
      confirmLabel: 'Remove package',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusyId(item._id);
    setError('');
    setNotice('');

    try {
      const result = await apiRequest<PackageRecord | { _id: string }>(
        `/api/packages/${item._id}`,
        { method: 'DELETE' },
      );
      setNotice(result.message || 'Package removed successfully.');
      toast(result.message || 'Package removed successfully.');
      setPackages((current) => current.filter((pkg) => pkg._id !== item._id));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to remove package');
      toast(actionError instanceof Error ? actionError.message : 'Failed to remove package', 'error');
    } finally {
      setBusyId('');
    }
  };

  const updatePackage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;

    setBusyId(editing._id);
    setFormError('');

    const body = {
      name: editing.name.trim(),
      description: editing.description.trim(),
      category: editing.category,
      pricePerPerson: Number(editing.pricePerPerson),
      minGuests: Number(editing.minGuests),
      images: editing.images,
      menuItems: editing.menuItems,
      additionalInfo: editing.additionalInfo,
      isActive: editing.isActive,
    };

    try {
      const result = await apiRequest<PackageRecord>(`/api/packages/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setPackages((current) =>
        current.map((pkg) =>
          pkg._id === editing._id ? { ...pkg, ...result.data } : pkg,
        ),
      );
      setNotice('Package information updated successfully.');
      toast('Package information updated successfully.');
      setEditing(null);
    } catch (actionError) {
      setFormError(actionError instanceof Error ? actionError.message : 'Failed to update package');
      toast(actionError instanceof Error ? actionError.message : 'Failed to update package', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage Catering Packages</h2>
        <p className="mt-2 text-sm text-orange-50">
          Review, update, publish, hide, or remove packages across the platform.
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

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void loadPackages();
            }}
            placeholder="Search packages..."
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
          >
            <option value="all">All visibility</option>
            <option value="active">Published</option>
            <option value="inactive">Hidden / inactive</option>
          </select>
          <button
            type="button"
            onClick={() => void loadPackages()}
            className="h-10 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Search & Filter
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading packages...</p>
        ) : packages.length === 0 ? (
          <div className="p-10 text-center">
            <DashboardIcon name="box" className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 font-semibold text-gray-700">No packages found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Package</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Manager</th>
                  <th className="px-5 py-3">Visibility</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {packages.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">{item.name}</p>
                      <p className="mt-0.5 max-w-xs truncate text-xs text-gray-400">
                        {item.description}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{item.category}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">
                      ৳{item.pricePerPerson.toLocaleString('en-BD')}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {item.manager?.name || 'Not assigned'}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.isActive ? 'Published' : 'Hidden'} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => void viewDetails(item)} disabled={busyId === item._id} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">
                          Details
                        </button>
                        <button type="button" onClick={() => setEditing({ ...item, images: item.images ?? [], menuItems: item.menuItems ?? [], additionalInfo: item.additionalInfo ?? '' })} disabled={busyId === item._id} className="rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700">
                          Edit
                        </button>
                        <button type="button" onClick={() => void toggleVisibility(item)} disabled={busyId === item._id} className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700">
                          {item.isActive ? 'Hide' : 'Publish'}
                        </button>
                        <button type="button" onClick={() => void removePackage(item)} disabled={busyId === item._id} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                          Remove
                        </button>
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
        <div className="fixed inset-0 z-50 flex justify-end bg-gray-950/40" role="dialog" aria-modal="true">
          <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{details.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{details.category}</p>
              </div>
              <button type="button" onClick={() => setDetails(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500">Close</button>
            </div>
            {details.images?.[0] && (
              <Image
                src={details.images[0]}
                alt={details.name}
                width={512}
                height={192}
                sizes="(max-width: 640px) 100vw, 464px"
                className="mt-5 h-48 w-full rounded-xl object-cover"
              />
            )}
            <p className="mt-5 text-sm leading-6 text-gray-600">{details.description}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Price / person</p><p className="mt-1 font-bold">৳{details.pricePerPerson.toLocaleString('en-BD')}</p></div>
              <div className="rounded-xl border p-4"><p className="text-xs text-gray-500">Minimum guests</p><p className="mt-1 font-bold">{details.minGuests}</p></div>
            </div>
            <div className="mt-5 rounded-xl border p-4 text-sm">
              <p><span className="text-gray-500">Manager:</span> <span className="ml-2 font-medium">{details.manager?.name || 'Not assigned'}</span></p>
              <p className="mt-2"><span className="text-gray-500">Visibility:</span> <span className="ml-2 font-medium">{details.isActive ? 'Published' : 'Hidden'}</span></p>
              {details.additionalInfo && <p className="mt-3 border-t pt-3 text-gray-600">{details.additionalInfo}</p>}
            </div>
            <h4 className="mt-6 font-bold text-gray-900">Included Menu Items</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {(details.menuItems ?? []).length === 0 ? (
                <p className="text-sm text-gray-500">No menu items listed.</p>
              ) : details.menuItems.map((item) => (
                <span key={item} className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-700">{item}</span>
              ))}
            </div>
          </aside>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={updatePackage} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-gray-900">Edit Package</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-sm font-semibold text-gray-500">Close</button>
            </div>
            {formError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">Name<input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3" /></label>
              <label className="text-sm font-medium text-gray-700">Category<select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3">{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="text-sm font-medium text-gray-700">Price / person<input type="number" min="1" value={editing.pricePerPerson} onChange={(event) => setEditing({ ...editing, pricePerPerson: Number(event.target.value) })} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3" /></label>
              <label className="text-sm font-medium text-gray-700">Minimum guests<input type="number" min="1" value={editing.minGuests} onChange={(event) => setEditing({ ...editing, minGuests: Number(event.target.value) })} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3" /></label>
            </div>
            <div className="mt-4">
              <ImageInput
                label="Package Image"
                value={editing.images?.[0] ?? ''}
                onChange={(value) => {
                  const [, ...rest] = editing.images ?? [];
                  setEditing({ ...editing, images: value ? [value, ...rest] : rest });
                }}
                placeholder="https://example.com/package.jpg"
              />
            </div>
            <label className="mt-4 block text-sm font-medium text-gray-700">Description<textarea value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} rows={4} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
            <label className="mt-4 block text-sm font-medium text-gray-700">Menu items (one per line)<textarea value={editing.menuItems.join('\n')} onChange={(event) => setEditing({ ...editing, menuItems: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean) })} rows={5} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
            <label className="mt-4 block text-sm font-medium text-gray-700">Additional information<textarea value={editing.additionalInfo} onChange={(event) => setEditing({ ...editing, additionalInfo: event.target.value })} rows={3} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
              <button type="submit" disabled={busyId === editing._id} className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save changes</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
