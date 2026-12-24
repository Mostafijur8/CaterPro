import Image from 'next/image';
import Link from 'next/link';
import {
  getFeaturedPackages,
  getPublicCategories,
  type CategorySummary,
  type PackageSummary,
} from '@/app/lib/server-api';

const FALLBACK_PACKAGE_IMAGE = '/images/hero-dish.jpg';
const FALLBACK_CATEGORY_IMAGE = '/images/hero-catering.jpg';
const CARD_IMAGE_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw';

export function PackagesSectionSkeleton() {
  return (
    <section className="container-page py-16 lg:py-15" aria-label="Loading featured packages">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Featured services</p>
          <h2 className="section-heading mt-3">Popular Catering Packages</h2>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="card overflow-hidden">
            <div className="aspect-[4/3] animate-pulse bg-gray-100" />
            <div className="space-y-3 p-3 sm:p-5">
              <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-gray-100" />
              <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CategoriesSectionSkeleton() {
  return (
    <section className="border-y border-gray-100 bg-white" aria-label="Loading categories">
      <div className="container-page py-16 lg:py-20">
        <div className="text-center">
          <p className="eyebrow">Browse by occasion</p>
          <h2 className="section-heading mt-3">Popular Categories</h2>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card overflow-hidden">
              <div className="aspect-[4/3] animate-pulse bg-gray-100" />
              <div className="space-y-3 p-3 sm:p-5">
                <div className="h-5 w-1/2 animate-pulse rounded bg-gray-100" />
                <div className="h-8 w-full animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function FeaturedPackagesSection() {
  let packages: PackageSummary[] = [];
  let failed = false;

  try {
    const result = await getFeaturedPackages();
    packages = (result.data ?? []).slice(0, 6);
  } catch {
    failed = true;
  }

  return (
    <section className="container-page py-16 lg:py-15">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Featured services</p>
          <h2 className="section-heading mt-3">Popular Catering Packages</h2>
        </div>
        <Link href="/packages" className="btn btn-secondary btn-sm">
          View all packages
        </Link>
      </div>

      {failed ? (
        <div className="card mt-8 p-10 text-center" role="alert">
          <p className="font-semibold text-gray-800">Unable to load featured packages right now</p>
          <p className="mt-1 text-sm text-gray-500">
            Please refresh the page or browse all packages.
          </p>
        </div>
      ) : packages.length === 0 ? (
        <div className="card mt-8 p-10 text-center">
          <p className="font-semibold text-gray-800">No packages available yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Featured catering packages will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {packages.map((item) => (
            <article
              key={item._id}
              className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-orange-50">
                <Image
                  src={item.images?.[0] || FALLBACK_PACKAGE_IMAGE}
                  alt={item.name}
                  fill
                  sizes={CARD_IMAGE_SIZES}
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-3 sm:p-5">
                <span className="w-fit max-w-full truncate rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 sm:px-3 sm:py-1 sm:text-xs">
                  {item.category}
                </span>
                <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-gray-900 sm:mt-3 sm:text-lg">
                  {item.name}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-gray-600 sm:mt-2 sm:text-sm">
                  {item.description}
                </p>
                <div className="mt-3 flex flex-col items-start gap-1.5 border-t border-gray-100 pt-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-4">
                  <div>
                    <p className="text-[10px] text-gray-500 sm:text-xs">From</p>
                    <p className="text-sm font-bold text-orange-700 sm:text-base">
                      ৳{item.pricePerPerson}
                      <span className="text-[10px] font-medium text-gray-500 sm:text-xs">
                        {' '}
                        /person
                      </span>
                    </p>
                  </div>
                  <p className="text-[11px] text-gray-500 sm:text-xs">
                    Min. {item.minGuests} guests
                  </p>
                </div>
                <Link
                  href={`/packages/${item._id}`}
                  className="btn btn-secondary mt-3 w-full px-2 py-2 text-xs sm:mt-4 sm:px-5 sm:py-3 sm:text-sm"
                >
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export async function PopularCategoriesSection() {
  const [categoriesResult, packagesResult] = await Promise.allSettled([
    getPublicCategories(),
    getFeaturedPackages(),
  ]);

  const failed = categoriesResult.status === 'rejected';
  const packageRows: PackageSummary[] =
    packagesResult.status === 'fulfilled' ? (packagesResult.value.data ?? []) : [];
  const categories: CategorySummary[] = failed
    ? []
    : (categoriesResult.value.data ?? []).slice(0, 6).map((category) => {
        if (category.image) return category;

        const matchingPackage = packageRows.find(
          (item) => item.category.toLowerCase() === category.name.toLowerCase(),
        );

        return {
          ...category,
          image: matchingPackage?.images?.[0] || FALLBACK_CATEGORY_IMAGE,
        };
      });

  return (
    <section className="border-y border-gray-100 bg-white">
      <div className="container-page py-16 lg:py-20">
        <div className="text-center">
          <p className="eyebrow">Browse by occasion</p>
          <h2 className="section-heading mt-3">Popular Categories</h2>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {failed ? (
            <div className="card col-span-2 p-8 text-center lg:col-span-3" role="alert">
              <p className="text-sm font-semibold text-gray-700">
                Unable to load categories right now
              </p>
            </div>
          ) : categories.length === 0 ? (
            <div className="card col-span-2 p-8 text-center lg:col-span-3">
              <p className="text-sm font-semibold text-gray-700">No categories available yet</p>
            </div>
          ) : (
            categories.map((category) => (
              <Link
                key={category.name}
                href={`/packages?category=${encodeURIComponent(category.name)}`}
                className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                aria-label={`Browse ${category.name} packages`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-orange-50">
                  <Image
                    src={category.image || FALLBACK_CATEGORY_IMAGE}
                    alt={category.name}
                    fill
                    sizes={CARD_IMAGE_SIZES}
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-5">
                  <h3 className="line-clamp-2 text-sm font-bold leading-snug text-gray-900 sm:text-lg">
                    {category.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-600 sm:mt-1.5 sm:text-sm">
                    {category.description}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export function PartnerCtaSection() {
  return (
    <section className="container-page py-16 lg:py-20">
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-stone-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
        <div>
          <p className="text-sm font-semibold text-orange-300">Grow your catering business</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Become a CaterPro Partner
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-300">
            Reach more customers, manage bookings, and build a professional catering brand.
          </p>
        </div>
        <Link href="/dashboard/customer" className="btn btn-primary shrink-0">
          Become a Catering Partner
        </Link>
      </div>
    </section>
  );
}
