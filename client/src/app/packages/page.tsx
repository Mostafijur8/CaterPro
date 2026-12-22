'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

interface CateringPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
}

interface PackagesResponse {
  success: boolean;
  data: CateringPackage[];
  message?: string;
}

type SortOption = 'default' | 'price-asc' | 'price-desc';

const PAGE_SIZE = 6;

export default function PackagesPage() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<SortOption>('default');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error('API URL is not configured');
        }

        const response = await fetch(`${apiUrl}/api/packages`);

        if (!response.ok) {
          throw new Error('Failed to fetch packages');
        }

        const result: PackagesResponse = await response.json();

        if (!result.success) {
          throw new Error(result.message || 'Something went wrong');
        }

        setPackages(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(packages.map((item) => item.category))).sort(),
    [packages],
  );

  const filteredPackages = useMemo(() => {
    const term = search.trim().toLowerCase();
    const parsedMin = minPrice.trim() === '' ? null : Number(minPrice);
    const parsedMax = maxPrice.trim() === '' ? null : Number(maxPrice);

    const result = packages.filter((item) => {
      if (term && !item.name.toLowerCase().includes(term)) return false;
      if (category && item.category !== category) return false;
      if (parsedMin !== null && Number.isFinite(parsedMin) && item.pricePerPerson < parsedMin) {
        return false;
      }
      if (parsedMax !== null && Number.isFinite(parsedMax) && item.pricePerPerson > parsedMax) {
        return false;
      }
      return true;
    });

    if (sort === 'price-asc') {
      return [...result].sort((a, b) => a.pricePerPerson - b.pricePerPerson);
    }

    if (sort === 'price-desc') {
      return [...result].sort((a, b) => b.pricePerPerson - a.pricePerPerson);
    }

    return result;
  }, [packages, search, category, minPrice, maxPrice, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visiblePackages = filteredPackages.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const hasActiveFilters = Boolean(
    search.trim() || category || minPrice || maxPrice || sort !== 'default',
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setSort('default');
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-5 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 text-center sm:mb-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-orange-600 sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs sm:tracking-widest">
            <span className="h-1 w-1 rounded-full bg-orange-500 sm:h-1.5 sm:w-1.5" />
            Discover Our Services
          </span>

          <h1 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-gray-900 sm:mt-4 sm:text-4xl md:text-5xl">
            Explore{' '}
            <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
              Catering Packages
            </span>
          </h1>

          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-gray-500 sm:mt-4 sm:max-w-2xl sm:text-base">
            Find the perfect catering package for your special event.
          </p>
        </div>

        {loading && <p className="py-12 text-center text-gray-600">Loading packages...</p>}

        {error && <p className="rounded-lg bg-red-50 p-5 text-center text-red-600">{error}</p>}

        {!loading && !error && packages.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-800">No Packages Available</h2>
            <p className="mt-2 text-gray-500">Catering packages will appear here when available.</p>
          </div>
        )}

        {!loading && !error && packages.length > 0 && (
          <>
            <div className="mb-5 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:mb-8 sm:rounded-2xl sm:p-4">
              <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
                <label className="col-span-2 block text-xs font-medium text-gray-700 sm:text-sm lg:col-span-1">
                  Search
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by package name"
                    className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-normal text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  />
                </label>

                <label className="block min-w-0 text-xs font-medium text-gray-700 sm:text-sm">
                  Category
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs font-normal text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block min-w-0 text-xs font-medium text-gray-700 sm:text-sm">
                  Sort by price
                  <select
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as SortOption);
                      setPage(1);
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs font-normal text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  >
                    <option value="default">Default (Newest)</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </label>

                <label className="block min-w-0 text-xs font-medium text-gray-700 sm:text-sm">
                  Min price (৳)
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(event) => {
                      setMinPrice(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Min"
                    className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-normal text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  />
                </label>

                <label className="block min-w-0 text-xs font-medium text-gray-700 sm:text-sm">
                  Max price (৳)
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(event) => {
                      setMaxPrice(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Max"
                    className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-normal text-gray-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  />
                </label>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 sm:mt-4 sm:gap-3 sm:pt-4">
                <p className="text-xs text-gray-600 sm:text-sm">
                  Showing{' '}
                  <span className="font-semibold text-gray-900">
                    {filteredPackages.length}
                  </span>{' '}
                  of <span className="font-semibold text-gray-900">{packages.length}</span>{' '}
                  available packages
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={!hasActiveFilters}
                  className="rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:py-2 sm:text-sm"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {filteredPackages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <h2 className="text-xl font-semibold text-gray-800">No Matching Packages</h2>
                <p className="mt-2 text-gray-500">
                  Try adjusting your search or clearing the applied filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-7 lg:grid-cols-3">
                {visiblePackages.map((item) => (
                  <article
                    key={item._id}
                    className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl"
                  >
                    {item.images?.[0] ? (
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="h-28 w-full object-cover sm:h-52"
                      />
                    ) : (
                      <div className="flex h-28 items-center justify-center bg-gray-100 px-2 text-center text-xs text-gray-400 sm:h-52 sm:text-base">
                        No Image Available
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-3 sm:p-5">
                      <span className="w-fit max-w-full truncate rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-600 sm:px-3 sm:py-1 sm:text-xs">
                        {item.category}
                      </span>

                      <h2 className="mt-2 break-words text-sm font-bold leading-snug text-gray-900 sm:mt-4 sm:text-xl">
                        {item.name}
                      </h2>

                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-600 sm:mt-2 sm:line-clamp-3 sm:text-sm">
                        {item.description}
                      </p>

                      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 border-t pt-3 sm:mt-5 sm:items-center sm:pt-4">
                        <div>
                          <p className="text-[10px] text-gray-500 sm:text-xs">
                            Price per person
                          </p>
                          <p className="text-base font-bold text-orange-600 sm:text-xl">
                            ৳{item.pricePerPerson}
                          </p>
                        </div>

                        <p className="text-[10px] text-gray-500 sm:text-sm">
                          Min. {item.minGuests} guests
                        </p>
                      </div>

                      <Link
                        href={`/packages/${item._id}`}
                        className="mt-3 block w-full rounded-lg bg-orange-600 px-2 py-2 text-center text-xs font-semibold text-white transition hover:bg-orange-700 sm:mt-5 sm:px-4 sm:py-3 sm:text-base"
                      >
                        View Details
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      aria-current={pageNumber === currentPage ? 'page' : undefined}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        pageNumber === currentPage
                          ? 'bg-orange-600 text-white'
                          : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
