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

export default function HomeSections() {
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; description: string; image: string }>>([]);

  useEffect(() => {
    void Promise.all([
      fetch('/api/packages?limit=6&sort=default', { cache: 'no-store' }),
      fetch('/api/categories', { cache: 'no-store' }),
    ]).then(async ([packageResponse, categoryResponse]) => {
      const [packageResult, categoryResult] = await Promise.all([
        packageResponse.json().catch(() => null),
        categoryResponse.json().catch(() => null),
      ]);
      if (packageResult?.success) setPackages(packageResult.data.slice(0, 6));
      if (categoryResult?.success) setCategories(categoryResult.data.slice(0, 6));
    });
  }, []);

  return (
    <>
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-wide text-orange-700 sm:text-sm sm:text-orange-600 sm:normal-case sm:tracking-normal">Featured services</p><h2 className="mt-2 text-2xl font-extrabold leading-tight text-orange-700 sm:text-3xl sm:text-gray-900">Popular Catering Packages</h2></div>
          <Link href="/packages" className="shrink-0 rounded-full border border-orange-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-orange-700 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 sm:px-4 sm:py-2 sm:text-sm sm:text-orange-600">View all</Link>
        </div>
        {packages.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed p-10 text-center text-gray-500">Featured packages will appear here.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3">
            {packages.map((item) => (
              <article key={item._id} className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:rounded-2xl">
                {item.images?.[0] ? <img src={item.images[0]} alt={item.name} className="h-28 w-full object-cover sm:h-48" /> : <div className="h-28 bg-orange-50 sm:h-48" />}
                <div className="p-2.5 sm:p-5"><div className="min-h-6 text-center sm:min-h-7"><span className="inline-flex max-w-full items-center justify-center truncate rounded-full bg-orange-500 px-2.5 py-1 text-[9px] font-bold text-white shadow-sm sm:px-3 sm:py-1.5 sm:text-xs sm:bg-orange-50 sm:text-orange-700">{item.category}</span></div><h3 className="mt-1.5 line-clamp-2 text-center text-sm font-bold leading-tight text-gray-800 sm:mt-2 sm:text-left sm:text-lg sm:text-gray-900">{item.name}</h3><p className="mt-1.5 hidden line-clamp-2 text-sm text-gray-500 sm:block">{item.description}</p><div className="mt-2 flex flex-col gap-1.5 sm:mt-4 sm:flex-row sm:items-center sm:justify-between"><b className="text-center text-xs font-extrabold text-orange-700 sm:text-left sm:text-base sm:text-orange-600">৳{item.pricePerPerson}/person</b><Link href={`/packages/${item._id}`} className="text-center text-[11px] font-bold text-orange-700 sm:text-right sm:text-sm sm:text-orange-600">View Details</Link></div></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="bg-gray-50 px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-3xl font-bold text-gray-900">Popular Categories</h2>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {(categories.length ? categories : [
              { name: 'Wedding Catering', description: 'Elegant wedding menus', image: '' },
              { name: 'Corporate Catering', description: 'Professional event dining', image: '' },
              { name: 'Birthday Catering', description: 'Fun celebration menus', image: '' },
            ]).map((category) => (
              <article key={category.name} className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 text-center shadow-sm sm:rounded-2xl sm:p-5">
                {category.image && <img src={category.image} alt="" className="mb-2 h-24 w-full rounded-lg object-cover sm:mb-4 sm:h-32 sm:rounded-xl" />}
                <h3 className="line-clamp-2 text-sm font-bold text-orange-700 sm:text-base sm:text-gray-900">{category.name}</h3><p className="mt-1 hidden text-sm text-gray-500 sm:block">{category.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="rounded-3xl bg-gray-900 px-6 py-10 text-center text-white sm:px-10">
          <p className="text-sm font-bold text-orange-400">Grow your catering business</p>
          <h2 className="mt-2 text-3xl font-bold">Become a CaterPro Partner</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-gray-300">Reach more customers, manage bookings, and build a professional catering brand.</p>
          <Link href="/dashboard/customer" className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600">Become a Catering Partner</Link>
        </div>
      </section>
    </>
  );
}
