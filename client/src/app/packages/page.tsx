import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getPublicPackages } from '@/app/lib/server-api';
import PackagesBrowser from './PackagesBrowser';
import { PackagesGridSkeleton } from './PackagesSkeleton';

export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Catering Packages — CaterPro',
  description:
    'Explore CaterPro catering packages for weddings, corporate events, birthdays, and family gatherings.',
};

async function PackagesData() {
  const result = await getPublicPackages();
  return <PackagesBrowser initialPackages={result.data ?? []} />;
}

export default function PackagesPage() {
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

        <Suspense fallback={<PackagesGridSkeleton />}>
          <PackagesData />
        </Suspense>
      </div>
    </main>
  );
}
