'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import DashboardIcon from '@/app/components/dashboard/icons';
import ImageInput from '@/app/components/ImageInput';
import StatusBadge from '@/app/components/dashboard/StatusBadge';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

interface CategoryRecord {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  packageCount: number;
  activePackageCount: number;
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
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !result?.success) {
    throw new Error((result as (ApiResponse<T> & { message?: string }) | null)?.message || 'Request failed');
  }
  return result;
}

const EMPTY_CATEGORY = { name: '', description: '', image: '', isActive: true };

export default function ManageCategories() {
  const confirm = useConfirm();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [form, setForm] = useState(EMPTY_CATEGORY);

  const loadCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest<CategoryRecord[]>('/api/categories/admin/all');
      setCategories(result.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_CATEGORY);
    setFormOpen(true);
  };

  const openEdit = (category: CategoryRecord) => {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description,
      image: category.image,
      isActive: category.isActive,
    });
    setFormOpen(true);
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusyId(editing?._id || 'new');
    setError('');
    setNotice('');

    try {
      if (editing) {
        await apiRequest<CategoryRecord>(`/api/categories/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        setNotice('Category updated successfully.');
      } else {
        await apiRequest<CategoryRecord>('/api/categories', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setNotice('Category created successfully.');
      }
      setFormOpen(false);
      await loadCategories();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save category');
    } finally {
      setBusyId('');
    }
  };

  const toggleVisibility = async (category: CategoryRecord) => {
    const confirmed = await confirm({
      title: category.isActive ? 'Deactivate category?' : 'Activate category?',
      message: category.isActive
        ? `"${category.name}" will be hidden from public listings.`
        : `"${category.name}" will become visible to customers.`,
      confirmLabel: category.isActive ? 'Deactivate' : 'Activate',
      tone: category.isActive ? 'danger' : 'default',
    });
    if (!confirmed) return;

    setBusyId(category._id);
    setError('');
    setNotice('');
    try {
      await apiRequest<CategoryRecord>(`/api/categories/${category._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      setNotice(`Category ${category.isActive ? 'deactivated' : 'activated'} successfully.`);
      await loadCategories();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to update category');
    } finally {
      setBusyId('');
    }
  };

  const deleteCategory = async (category: CategoryRecord) => {
    const confirmed = await confirm({
      title: `Delete "${category.name}"?`,
      message: 'This category will be permanently removed. Categories with existing packages may be protected.',
      confirmLabel: 'Delete category',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusyId(category._id);
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{ _id: string }>(`/api/categories/${category._id}`, {
        method: 'DELETE',
      });
      setNotice(result.message || 'Category deleted successfully.');
      await loadCategories();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to delete category');
    } finally {
      setBusyId('');
    }
  };

  const filtered = categories.filter((category) =>
    `${category.name} ${category.description}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Manage Catering Categories</h2>
          <p className="mt-2 text-sm text-orange-50">Create, update, activate, and remove service categories.</p>
        </div>
        <button type="button" onClick={openCreate} className="w-fit rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-orange-700">
          + Add Category
        </button>
      </section>

      {(error || notice) && (
        <div role={error ? 'alert' : 'status'} className={`rounded-xl border p-4 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {error || notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="text-lg font-bold text-gray-900">Catering Categories</h3><p className="text-sm text-gray-500">{filtered.length} categories</p></div>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search categories..." className="h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 sm:w-64" />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading categories...</p>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center"><DashboardIcon name="tag" className="mx-auto h-8 w-8 text-gray-300" /><p className="mt-3 font-semibold text-gray-700">No categories found</p></div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((category) => (
              <article key={category._id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {category.image ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    width={480}
                    height={144}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-orange-50"><DashboardIcon name="tag" className="h-10 w-10 text-orange-400" /></div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><h4 className="font-bold text-gray-900">{category.name}</h4><p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-gray-500">{category.description || 'No description provided.'}</p></div>
                    <StatusBadge status={category.isActive ? 'Active' : 'Inactive'} />
                  </div>
                  <p className="mt-3 text-xs text-gray-400">{category.packageCount} package{category.packageCount === 1 ? '' : 's'} · {category.activePackageCount} active</p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => openEdit(category)} disabled={busyId === category._id} className="flex-1 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700">Edit</button>
                    <button type="button" onClick={() => void toggleVisibility(category)} disabled={busyId === category._id} className="flex-1 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700">{category.isActive ? 'Deactivate' : 'Activate'}</button>
                    <button type="button" onClick={() => void deleteCategory(category)} disabled={busyId === category._id} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={saveCategory} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-gray-900">{editing ? 'Edit Category' : 'Add Category'}</h3><button type="button" onClick={() => setFormOpen(false)} className="text-sm font-semibold text-gray-500">Close</button></div>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-gray-700">Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} maxLength={60} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3" /></label>
              <label className="block text-sm font-medium text-gray-700">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={500} rows={4} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
              <ImageInput
                label="Category Image"
                value={form.image}
                onChange={(value) => setForm({ ...form, image: value })}
                placeholder="https://example.com/category.jpg"
              />
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active / visible</label>
            </div>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600">Cancel</button><button type="submit" disabled={busyId !== '' && busyId !== 'new'} className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{editing ? 'Save changes' : 'Create category'}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
