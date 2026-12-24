import type { Metadata } from 'next';
import { Suspense } from 'react';
import Hero from './components/Hero';
import {
  CategoriesSectionSkeleton,
  FeaturedPackagesSection,
  PackagesSectionSkeleton,
  PartnerCtaSection,
  PopularCategoriesSection,
} from './components/HomeSections';

export const revalidate = 0;

export const metadata: Metadata = {
  title: 'CaterPro — Premium Catering & Event Services',
  description:
    'Discover trusted caterers, curated menus, and effortless booking for weddings, corporate events, and celebrations with CaterPro.',
};

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <Suspense fallback={<PackagesSectionSkeleton />}>
        <FeaturedPackagesSection />
      </Suspense>
      <Suspense fallback={<CategoriesSectionSkeleton />}>
        <PopularCategoriesSection />
      </Suspense>
      <PartnerCtaSection />
    </main>
  );
}
