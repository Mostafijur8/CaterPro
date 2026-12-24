'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import DashboardIcon from '@/app/components/dashboard/icons';
import ImageInput from '@/app/components/ImageInput';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';
import { authorizedFetch } from '@/app/lib/authorized-fetch';

interface ManagedPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems?: string[];
  additionalInfo?: string;
  isActive: boolean;
}

interface ApiErrorIssue {
  field: string;
  message: string;
}

interface PackagesResponse {
  success: boolean;
  data: ManagedPackage[];
  message?: string;
  errors?: ApiErrorIssue[];
}

interface PackageResponse {
  success: boolean;
  data: ManagedPackage;
  message?: string;
  errors?: ApiErrorIssue[];
}

interface DeleteResponse {
  success: boolean;
  data?: ManagedPackage | { _id: string };
  message?: string;
  errors?: ApiErrorIssue[];
}

interface PackageFormState {
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  pricePerPerson: string;
  minGuests: string;
  menuItems: string[];
  additionalInfo: string;
}

type Notice = { type: 'success' | 'error'; text: string } | null;

const PACKAGES_ENDPOINT = '/api/packages';
const CATEGORIES = ['Wedding', 'Corporate', 'Birthday', 'Outdoor', 'Family'];

const inputClassName =
  'mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20';

function createEmptyForm(): PackageFormState {
  return {
    name: '',
    description: '',
    category: 'Wedding',
    imageUrl: '',
    pricePerPerson: '',
    minGuests: '',
    menuItems: [],
    additionalInfo: '',
  };
}

function getFormError(form: PackageFormState) {
  if (form.name.trim().length < 3) return 'Package name must be at least 3 characters.';
  if (form.description.trim().length < 10) return 'Description must be at least 10 characters.';

  const price = Number(form.pricePerPerson);
  if (!Number.isFinite(price) || price <= 0) {
    return 'Enter a valid price per person greater than 0.';
  }

  const minGuests = Number(form.minGuests);
  if (!Number.isInteger(minGuests) || minGuests < 1) {
    return 'Minimum guest count must be a whole number of at least 1.';
  }

  if (form.imageUrl.trim()) {
    try {
      new URL(form.imageUrl.trim());
    } catch {
      return 'Enter a valid image URL or choose a local image.';
    }
  }

  return '';
}

async function parseResponse<T extends { success: boolean; message?: string; errors?: ApiErrorIssue[] }>(
  response: Response,
): Promise<T> {
  const result = (await response.json().catch(() => null)) as T | null;

  if (!response.ok || !result?.success) {
    const detail = result?.errors?.[0]?.message;
    throw new Error(detail || result?.message || 'Something went wrong. Please try again.');
  }

  return result;
}

async function fetchManagerPackages() {
  const response = await authorizedFetch(`${PACKAGES_ENDPOINT}?mine=true&limit=100`, {
    credentials: 'include',
    cache: 'no-store',
  });
  const result = await parseResponse<PackagesResponse>(response);

  return result.data;
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function ManagePackages() {
  const confirm = useConfirm();
  const [packages, setPackages] = useState<ManagedPackage[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState<Notice>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<ManagedPackage | null>(null);
  const [form, setForm] = useState<PackageFormState>(createEmptyForm);
  const [menuItemInput, setMenuItemInput] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const loadPackages = async () => {
    setLoading(true);
    setLoadError('');

    try {
      setPackages(await fetchManagerPackages());
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Could not load your packages. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await fetchManagerPackages();

        if (!cancelled) {
          setPackages(data);
          setLoadError('');
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(getErrorMessage(error, 'Could not load your packages. Please try again.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const openCreateForm = () => {
    setEditingPackage(null);
    setForm(createEmptyForm());
    setMenuItemInput('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (item: ManagedPackage) => {
    setEditingPackage(item);
    setForm({
      name: item.name,
      description: item.description,
      category: item.category,
      imageUrl: item.images?.[0] ?? '',
      pricePerPerson: String(item.pricePerPerson),
      minGuests: String(item.minGuests),
      menuItems: item.menuItems ?? [],
      additionalInfo: item.additionalInfo ?? '',
    });
    setMenuItemInput('');
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (isSubmitting) return;

    setFormOpen(false);
    setEditingPackage(null);
    setFormError('');
  };

  const updateForm = <Key extends keyof PackageFormState>(
    key: Key,
    value: PackageFormState[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const addMenuItem = () => {
    const item = menuItemInput.trim();

    if (!item) return;

    if (form.menuItems.some((existing) => existing.toLowerCase() === item.toLowerCase())) {
      setMenuItemInput('');
      return;
    }

    if (form.menuItems.length >= 50) {
      setFormError('A package can have at most 50 menu items.');
      return;
    }

    updateForm('menuItems', [...form.menuItems, item]);
    setMenuItemInput('');
    setFormError('');
  };

  const removeMenuItem = (item: string) => {
    updateForm(
      'menuItems',
      form.menuItems.filter((menuItem) => menuItem !== item),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) return;

    const validationError = getFormError(form);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        pricePerPerson: Number(form.pricePerPerson),
        minGuests: Number(form.minGuests),
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        menuItems: form.menuItems,
        additionalInfo: form.additionalInfo.trim(),
      };

      const response = await authorizedFetch(
        editingPackage ? `${PACKAGES_ENDPOINT}/${editingPackage._id}` : PACKAGES_ENDPOINT,
        {
          method: editingPackage ? 'PATCH' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
      );

      const result = await parseResponse<PackageResponse>(response);

      setPackages((current) =>
        editingPackage
          ? current.map((item) => (item._id === result.data._id ? result.data : item))
          : [result.data, ...current],
      );
      setFormOpen(false);
      setEditingPackage(null);
      setNotice({
        type: 'success',
        text:
          result.message ??
          (editingPackage ? 'Package updated successfully.' : 'Package created successfully.'),
      });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not save the package. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: ManagedPackage) => {
    const confirmed = await confirm({
      title: `Delete "${item.name}"?`,
      message: 'This package will be removed from your storefront. This action cannot be undone.',
      confirmLabel: 'Delete package',
      tone: 'danger',
    });
    if (!confirmed) return;

    setDeletingId(item._id);
    setNotice(null);

    try {
      const response = await authorizedFetch(`${PACKAGES_ENDPOINT}/${item._id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await parseResponse<DeleteResponse>(response);

      setPackages((current) => {
        const updated = result.data;

        if (updated && 'isActive' in updated) {
          return current.map((pkg) => (pkg._id === updated._id ? updated : pkg));
        }

        return current.filter((pkg) => pkg._id !== item._id);
      });
      setNotice({ type: 'success', text: result.message ?? 'Package deleted successfully.' });
    } catch (error) {
      setNotice({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not delete the package.',
      });
    } finally {
      setDeletingId('');
    }
  };

  const categories = useMemo(
    () => Array.from(new Set(packages.map((item) => item.category))).sort(),
    [packages],
  );
  const visiblePackages = useMemo(() => {
    const term = search.trim().toLowerCase();
    return packages.filter((item) => {
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (!term) return true;
      return `${item.name} ${item.description} ${item.category}`.toLowerCase().includes(term);
    });
  }, [packages, search, categoryFilter]);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Catering Packages</h2>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Create, update, and remove the packages customers see on the packages page.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
        >
          <span className="text-lg leading-none">+</span>
          Add Package
        </button>
      </div>

      {notice && (
        <div
          className={`mb-5 flex items-start justify-between gap-3 rounded-xl border p-4 text-sm font-medium ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
          role="status"
        >
          <p>{notice.text}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="shrink-0 rounded p-0.5 opacity-70 transition hover:opacity-100"
          >
            <DashboardIcon name="close" className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white sm:h-80"
            />
          ))}
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadPackages()}
            className="mt-3 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !loadError && packages.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
            <DashboardIcon name="box" className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No packages yet</h3>
          <p className="mt-2 max-w-md text-sm text-gray-500">
            Add your first catering package so customers can discover and book your services.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
          >
            Create Your First Package
          </button>
        </div>
      )}

      {!loading && !loadError && packages.length > 0 && (
        <section className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search packages..."
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:col-span-2"
            />
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
            <span>{visiblePackages.length} of {packages.length} packages</span>
            {(search || categoryFilter) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setCategoryFilter(''); }}
                className="font-semibold text-orange-600 hover:text-orange-700"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
      )}

      {!loading && !loadError && packages.length > 0 && visiblePackages.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <DashboardIcon name="box" className="h-8 w-8 text-gray-300" />
          <p className="mt-3 font-semibold text-gray-700">No packages match your filters</p>
          <p className="mt-1 text-sm text-gray-500">Try changing or clearing the applied filters.</p>
        </div>
      )}

      {!loading && !loadError && visiblePackages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
          {visiblePackages.map((item) => (
            <article
              key={item._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="relative h-32 bg-gray-100 sm:h-44">
                {item.images?.[0] ? (
                  <Image
                    src={item.images[0]}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-gray-400">
                    <DashboardIcon name="box" className="h-8 w-8 sm:h-10 sm:w-10" />
                  </div>
                )}
                <div className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3 sm:gap-2">
                  <span className="rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-semibold text-gray-700 shadow-sm sm:px-2.5 sm:py-1 sm:text-[11px]">
                    {item.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-semibold shadow-sm sm:px-2.5 sm:py-1 sm:text-[11px] ${
                      item.isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {item.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-3 sm:p-5">
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-gray-900 sm:text-lg">{item.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-gray-500 sm:text-sm">{item.description}</p>

                <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-gray-50 p-2 text-[10px] sm:mt-4 sm:gap-3 sm:p-3 sm:text-sm">
                  <div>
                    <p className="text-[9px] text-gray-400 sm:text-xs">Price / person</p>
                    <p className="mt-0.5 font-bold text-orange-600">৳{item.pricePerPerson}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 sm:text-xs">Minimum guests</p>
                    <p className="mt-0.5 font-semibold text-gray-700">{item.minGuests}</p>
                  </div>
                </div>

                <p className="mt-2 text-[10px] text-gray-400 sm:mt-3 sm:text-xs">
                  {item.menuItems?.length ?? 0} included menu item
                  {(item.menuItems?.length ?? 0) === 1 ? '' : 's'}
                </p>

                <div className="mt-auto flex flex-col gap-1.5 pt-3 sm:flex-row sm:gap-2 sm:pt-5">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 text-[11px] font-semibold text-gray-700 transition hover:bg-gray-50 sm:px-3 sm:py-2 sm:text-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    disabled={deletingId === item._id}
                    className="flex-1 rounded-lg border border-red-200 px-2 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3 sm:py-2 sm:text-sm"
                  >
                    {deletingId === item._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-gray-900/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="package-form-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4">
              <div>
                <h3 id="package-form-title" className="text-lg font-bold text-gray-900">
                  {editingPackage ? 'Edit Package' : 'Create Package'}
                </h3>
                <p className="mt-0.5 text-sm text-gray-500">
                  {editingPackage
                    ? 'Update the details customers see for this package.'
                    : 'Add a complete catering package to your storefront.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={isSubmitting}
                aria-label="Close package form"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-60"
              >
                <DashboardIcon name="close" className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <label className="block text-sm font-medium text-gray-700">
                Package Name <span className="text-red-500">*</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) => updateForm('name', event.target.value)}
                  placeholder="e.g. Royal Wedding Feast"
                  required
                  minLength={3}
                  maxLength={120}
                  className={inputClassName}
                />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                Package Description <span className="text-red-500">*</span>
                <textarea
                  value={form.description}
                  onChange={(event) => updateForm('description', event.target.value)}
                  placeholder="Describe the food, service, and experience included in this package."
                  required
                  minLength={10}
                  maxLength={3000}
                  rows={4}
                  className={`${inputClassName} resize-y`}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-gray-700">
                  Catering Category <span className="text-red-500">*</span>
                  <select
                    value={form.category}
                    onChange={(event) => updateForm('category', event.target.value)}
                    required
                    className={inputClassName}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <ImageInput
                  label="Package Image"
                  value={form.imageUrl}
                  onChange={(value) => updateForm('imageUrl', value)}
                  placeholder="https://example.com/package.jpg"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-gray-700">
                  Price Per Person (৳) <span className="text-red-500">*</span>
                  <input
                    type="number"
                    value={form.pricePerPerson}
                    onChange={(event) => updateForm('pricePerPerson', event.target.value)}
                    placeholder="e.g. 1250"
                    required
                    min="1"
                    step="1"
                    className={inputClassName}
                  />
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Minimum Guest Count <span className="text-red-500">*</span>
                  <input
                    type="number"
                    value={form.minGuests}
                    onChange={(event) => updateForm('minGuests', event.target.value)}
                    placeholder="e.g. 50"
                    required
                    min="1"
                    step="1"
                    className={inputClassName}
                  />
                </label>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700">Included Menu Items</p>
                <p className="mt-0.5 text-xs text-gray-500">
                  Add the dishes and services included in this package.
                </p>

                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={menuItemInput}
                    onChange={(event) => setMenuItemInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addMenuItem();
                      }
                    }}
                    placeholder="e.g. Kacchi Biryani"
                    maxLength={120}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="button"
                    onClick={addMenuItem}
                    className="shrink-0 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
                  >
                    Add
                  </button>
                </div>

                {form.menuItems.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {form.menuItems.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 py-1 pl-3 pr-1.5 text-xs font-medium text-gray-700"
                      >
                        {item}
                        <button
                          type="button"
                          onClick={() => removeMenuItem(item)}
                          aria-label={`Remove ${item}`}
                          className="rounded-full p-0.5 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700"
                        >
                          <DashboardIcon name="close" className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <label className="block text-sm font-medium text-gray-700">
                Additional Information
                <textarea
                  value={form.additionalInfo}
                  onChange={(event) => updateForm('additionalInfo', event.target.value)}
                  placeholder="Anything else customers should know? Delivery, setup, customizations..."
                  maxLength={2000}
                  rows={3}
                  className={`${inputClassName} resize-y`}
                />
              </label>

              {formError && (
                <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-red-600" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSubmitting}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Saving...'
                    : editingPackage
                      ? 'Update Package'
                      : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
