'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import DashboardIcon from '@/app/components/dashboard/icons';

interface CateringPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  isActive: boolean;
}

interface ApiResponse {
  success: boolean;
  data: CateringPackage[];
  message?: string;
}

type SortOption = 'default' | 'price-asc' | 'price-desc';

export default function ExplorePackages() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<SortOption>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    void fetch('/api/categories', { cache: 'no-store' })
      .then((response) => response.json())
      .then((result: { success: boolean; data?: Array<{ name: string }> }) => {
        if (result.success && Array.isArray(result.data)) {
          setCategories(result.data.map((item) => item.name).filter(Boolean).sort());
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadPackages = async () => {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({ limit: '100' });
        if (search.trim()) params.set('search', search.trim());
        if (category) params.set('category', category);
        if (sort === 'price-asc') params.set('sort', 'price_asc');
        if (sort === 'price-desc') params.set('sort', 'price_desc');
        if (minPrice.trim()) params.set('minPrice', minPrice.trim());
        if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());

        const response = await fetch(`/api/packages?${params.toString()}`, {
          credentials: 'include',
          cache: 'no-store',
        });
        const result = (await response.json().catch(() => null)) as ApiResponse | null;

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || 'Could not load catering packages');
        }

        if (!cancelled) {
          setPackages(result.data.filter((item) => item.isActive !== false));
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load packages');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = window.setTimeout(() => void loadPackages(), 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, category, sort, minPrice, maxPrice]);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setSort('default');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Explore Catering Packages</h2>
        <p className="mt-2 max-w-xl text-sm text-orange-50">
          Compare available catering services and submit a booking request.
        </p>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-medium text-gray-700 sm:text-sm">
            Search
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Package name"
              className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3 text-sm font-normal outline-none focus:border-orange-400"
            />
          </label>

          <label className="text-xs font-medium text-gray-700 sm:text-sm">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3 text-sm font-normal"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-gray-700 sm:text-sm">
            Sort by price
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3 text-sm font-normal"
            >
              <option value="default">Newest</option>
              <option value="price-asc">Low to High</option>
              <option value="price-desc">High to Low</option>
            </select>
          </label>

          <label className="text-xs font-medium text-gray-700 sm:text-sm">
            Price range
            <span className="mt-1.5 flex gap-2">
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                placeholder="Min"
                className="h-10 w-1/2 rounded-lg border border-gray-200 px-2 text-sm font-normal"
              />
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                placeholder="Max"
                className="h-10 w-1/2 rounded-lg border border-gray-200 px-2 text-sm font-normal"
              />
            </span>
          </label>

          <div className="flex items-end">
            <button
              type="button"
              onClick={clearFilters}
              className="h-10 w-full rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Loading catering packages...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      ) : packages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <DashboardIcon name="box" className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 font-semibold text-gray-700">No catering packages found</p>
          <p className="mt-1 text-sm text-gray-500">Try changing or clearing the applied filters.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500">
            <span className="font-semibold text-gray-900">{packages.length}</span>{' '}
            available packages
          </p>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {packages.map((item) => (
              <article
                key={item._id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                {item.images?.[0] ? (
                  <img
                    src={item.images[0]}
                    alt={item.name}
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-orange-50">
                    <DashboardIcon name="box" className="h-10 w-10 text-orange-300" />
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-gray-900">{item.name}</h3>
                    <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700">
                      {item.category}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-3 min-h-[60px] text-sm leading-5 text-gray-500">
                    {item.description}
                  </p>

                  <div className="mt-4 flex items-end justify-between gap-3 border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-400">Per person</p>
                      <p className="mt-0.5 text-lg font-bold text-orange-600">
                        ৳{item.pricePerPerson.toLocaleString('en-BD')}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">
                      Min. {item.minGuests} guests
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      href={`/packages/${item._id}`}
                      className="rounded-lg border border-orange-200 px-3 py-2.5 text-center text-xs font-semibold text-orange-700 transition hover:bg-orange-50"
                    >
                      View Details
                    </Link>
                    <Link
                      href={`/packages/${item._id}`}
                      className="rounded-lg bg-orange-600 px-3 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-orange-700"
                    >
                      Book Package
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
