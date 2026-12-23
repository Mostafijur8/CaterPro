'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface PackageRecord {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
}

interface CategoryRecord {
  name: string;
  description: string;
  image: string;
}

const FALLBACK_PACKAGE_IMAGE = '/images/hero-dish.jpg';
const FALLBACK_CATEGORY_IMAGE = '/images/hero-catering.jpg';

const fallbackCategories: CategoryRecord[] = [
  { name: 'Wedding Catering', description: 'Elegant wedding menus', image: FALLBACK_CATEGORY_IMAGE },
  { name: 'Corporate Catering', description: 'Professional event dining', image: '/images/hero-dish.jpg' },
  { name: 'Birthday Catering', description: 'Fun celebration menus', image: FALLBACK_CATEGORY_IMAGE },
];

export default function HomeSections() {
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.all([
      fetch('/api/packages?limit=6&sort=default', { cache: 'no-store' }),
      fetch('/api/categories', { cache: 'no-store' }),
    ])
      .then(async ([packageResponse, categoryResponse]) => {
        const [packageResult, categoryResult] = await Promise.all([
          packageResponse.json().catch(() => null),
          categoryResponse.json().catch(() => null),
        ]);
        if (packageResult?.success) setPackages(packageResult.data.slice(0, 6));
        if (categoryResult?.success) setCategories(categoryResult.data.slice(0, 6));
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleCategories = categories.length > 0 ? categories : fallbackCategories;

  return (
    <>
      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured services</p>
            <h2 className="section-heading mt-3">Popular Catering Packages</h2>
          </div>
          <Link href="/packages" className="btn btn-secondary btn-sm">
            View all packages
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading featured packages">
            {[0, 1, 2].map((item) => (
              <div key={item} className="card overflow-hidden">
                <div className="aspect-[4/3] animate-pulse bg-gray-100" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-gray-100" />
                  <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : packages.length === 0 ? (
          <div className="card mt-8 p-10 text-center">
            <p className="font-semibold text-gray-800">No packages available yet</p>
            <p className="mt-1 text-sm text-gray-500">Featured catering packages will appear here.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((item) => (
              <article key={item._id} className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-orange-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.images?.[0] || FALLBACK_PACKAGE_IMAGE}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="w-fit max-w-full truncate rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                    {item.category}
                  </span>
                  <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-gray-900">
                    {item.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">
                    {item.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-500">From</p>
                      <p className="text-base font-bold text-orange-700">
                        ৳{item.pricePerPerson}
                        <span className="text-xs font-medium text-gray-500"> /person</span>
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">Min. {item.minGuests} guests</p>
                  </div>
                  <Link href={`/packages/${item._id}`} className="btn btn-secondary btn-sm mt-4 w-full">
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-gray-100 bg-white">
        <div className="container-page py-16 lg:py-20">
          <div className="text-center">
            <p className="eyebrow">Browse by occasion</p>
            <h2 className="section-heading mt-3">Popular Categories</h2>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCategories.map((category) => (
              <article key={category.name} className="card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-orange-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image || FALLBACK_CATEGORY_IMAGE}
                    alt={category.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-bold text-gray-900">{category.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{category.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-stone-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-semibold text-orange-300">Grow your catering business</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Become a CaterPro Partner</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-300">
              Reach more customers, manage bookings, and build a professional catering brand.
            </p>
          </div>
          <Link href="/dashboard/customer" className="btn btn-primary shrink-0">
            Become a Catering Partner
          </Link>
        </div>
      </section>
    </>
  );
}
