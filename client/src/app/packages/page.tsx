'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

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
const FALLBACK_PACKAGE_IMAGE = '/images/hero-dish.jpg';

function PackagesContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category')?.trim() || '';
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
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

  useEffect(() => {
    const selectedCategory = searchParams.get('category')?.trim() || '';
    setCategory(selectedCategory);
    setPage(1);
  }, [searchParams]);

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
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 text-center sm:mb-12">
          <span className="eyebrow">Discover our services</span>
          <h1 className="page-heading mt-4">
            Explore <span className="text-orange-600">Catering Packages</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
            Find the perfect catering package for your special event.
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3" aria-label="Loading packages">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="card overflow-hidden">
                <div className="aspect-[4/3] animate-pulse bg-gray-100" />
                <div className="space-y-3 p-3 sm:p-5">
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
                  <div className="h-6 w-3/4 animate-pulse rounded bg-gray-100" />
                  <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
                  <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && packages.length === 0 && (
          <div className="card border-dashed p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-900">No Packages Available</h2>
            <p className="mt-2 text-sm text-gray-500">
              Catering packages will appear here when available.
            </p>
          </div>
        )}

        {!loading && !error && packages.length > 0 && (
          <>
            <div className="card mb-8 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <label className="text-xs font-semibold text-gray-700 sm:col-span-2 sm:text-sm lg:col-span-1">
                  Search
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by package name"
                    className="input mt-1.5 font-normal"
                  />
                </label>

                <label className="min-w-0 text-xs font-semibold text-gray-700 sm:text-sm">
                  Category
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      setPage(1);
                    }}
                    className="input mt-1.5 font-normal"
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="min-w-0 text-xs font-semibold text-gray-700 sm:text-sm">
                  Sort by price
                  <select
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as SortOption);
                      setPage(1);
                    }}
                    className="input mt-1.5 font-normal"
                  >
                    <option value="default">Default (Newest)</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </label>

                <label className="min-w-0 text-xs font-semibold text-gray-700 sm:text-sm">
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
                    className="input mt-1.5 font-normal"
                  />
                </label>

                <label className="min-w-0 text-xs font-semibold text-gray-700 sm:text-sm">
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
                    className="input mt-1.5 font-normal"
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-600 sm:text-sm">
                  Showing <span className="font-semibold text-gray-900">{filteredPackages.length}</span> of{' '}
                  <span className="font-semibold text-gray-900">{packages.length}</span> available packages
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={!hasActiveFilters}
                  className="btn btn-secondary btn-sm"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {filteredPackages.length === 0 ? (
              <div className="card border-dashed p-12 text-center">
                <h2 className="text-xl font-semibold text-gray-900">No Matching Packages</h2>
                <p className="mt-2 text-sm text-gray-500">
                  Try adjusting your search or clearing the applied filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                {visiblePackages.map((item) => (
                  <article
                    key={item._id}
                    className="card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-orange-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.images?.[0] || FALLBACK_PACKAGE_IMAGE}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-3 sm:p-5">
                      <span className="w-fit max-w-full truncate rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 sm:px-3 sm:py-1 sm:text-xs">
                        {item.category}
                      </span>

                      <h2 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-gray-900 sm:mt-3 sm:text-lg lg:text-xl">
                        {item.name}
                      </h2>

                      <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-gray-600 sm:mt-2 sm:line-clamp-3 sm:text-sm">
                        {item.description}
                      </p>

                      <div className="mt-3 flex flex-col items-start gap-1.5 border-t border-gray-100 pt-3 sm:mt-5 sm:flex-row sm:items-end sm:justify-between sm:gap-3 sm:pt-4">
                        <div>
                          <p className="text-[10px] text-gray-500 sm:text-xs">Price per person</p>
                          <p className="text-base font-bold text-orange-700 sm:text-xl">
                            ৳{item.pricePerPerson}
                          </p>
                        </div>

                        <p className="text-[11px] text-gray-500 sm:text-sm">Min. {item.minGuests} guests</p>
                      </div>

                      <Link
                        href={`/packages/${item._id}`}
                        className="btn btn-primary mt-3 w-full px-2 py-2 text-xs sm:mt-4 sm:px-5 sm:py-3 sm:text-sm"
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
                  className="btn btn-neutral btn-sm"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    aria-current={pageNumber === currentPage ? 'page' : undefined}
                    className={`btn btn-sm ${
                      pageNumber === currentPage ? 'btn-primary' : 'btn-neutral'
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="btn btn-neutral btn-sm"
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

export default function PackagesPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#fffbf7] px-5 py-14"><div className="mx-auto max-w-7xl"><p className="text-center text-sm text-gray-500">Loading packages...</p></div></main>}>
      <PackagesContent />
    </Suspense>
  );
}
