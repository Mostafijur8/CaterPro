import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ApiRequestError,
  getPackageReviews,
  getPublicPackage,
  type ReviewRecord,
} from '@/app/lib/server-api';
import BookingPanel from './BookingPanel';
import ReviewsSection from './ReviewsSection';

export const revalidate = 0;

const FALLBACK_PACKAGE_IMAGE = '/images/hero-dish.jpg';

export async function generateMetadata({
  params,
}: PageProps<'/packages/[id]'>): Promise<Metadata> {
  const { id } = await params;

  try {
    const result = await getPublicPackage(id);
    const item = result.data;

    return {
      title: `${item.name} — CaterPro`,
      description: item.description,
    };
  } catch {
    return {
      title: 'Package Not Found — CaterPro',
    };
  }
}

export default async function PackageDetailsPage({
  params,
}: PageProps<'/packages/[id]'>) {
  const { id } = await params;

  const packagePromise = getPublicPackage(id);
  const reviewsPromise = getPackageReviews(id).catch(() => null);

  let packageResult;
  try {
    packageResult = await packagePromise;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const reviewsResult = await reviewsPromise;
  const item = packageResult.data;
  const reviews: ReviewRecord[] = reviewsResult?.data ?? [];
  const reviewSummary = reviewsResult?.summary ?? {
    averageRating: item.rating ?? 0,
    reviewCount: item.reviewCount ?? 0,
  };
  const primaryImage = item.images?.[0] || FALLBACK_PACKAGE_IMAGE;
  const isInlineImage = primaryImage.startsWith('data:');

  return (
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/packages" className="text-sm font-semibold text-orange-700 transition-colors hover:text-orange-800">
          ← Back to Packages
        </Link>

        <section className="card mt-6 grid gap-8 p-5 sm:p-8 md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-orange-50">
            <Image
              src={primaryImage}
              alt={item.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              preload={!isInlineImage}
              fetchPriority={isInlineImage ? undefined : 'high'}
              className="object-cover"
            />
          </div>

          <div>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
              {item.category}
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">{item.name}</h1>

            <p className="mt-4 leading-7 text-gray-600">{item.description}</p>

            {item.menuItems && item.menuItems.length > 0 && (
              <div className="mt-7">
                <h2 className="text-lg font-bold text-gray-900">Included Menu Items</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {item.menuItems.map((menuItem) => (
                    <li key={menuItem} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      {menuItem}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.additionalInfo && (
              <div className="mt-7">
                <h2 className="text-lg font-bold text-gray-900">Additional Information</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-600">
                  {item.additionalInfo}
                </p>
              </div>
            )}

            {item.manager && (
              <div className="mt-7 rounded-xl border border-gray-200 p-4">
                <h2 className="font-bold text-gray-900">Catering Manager</h2>
                <p className="mt-1.5 text-sm font-semibold text-gray-800">{item.manager.name}</p>
                <p className="text-sm text-gray-500">{item.manager.email}</p>
                {item.manager.phone && <p className="text-sm text-gray-500">{item.manager.phone}</p>}
              </div>
            )}

            <div className="mt-7 rounded-xl bg-orange-50 p-5">
              <p className="text-sm text-gray-600">Price Per Person</p>
              <p className="mt-1 text-3xl font-bold text-orange-700">৳{item.pricePerPerson}</p>
              <p className="mt-2 text-sm text-gray-600">Minimum Guests: {item.minGuests}</p>
            </div>

            <BookingPanel
              packageId={item._id}
              packageName={item.name}
              pricePerPerson={item.pricePerPerson}
              minGuests={item.minGuests}
            />
          </div>
        </section>

        <ReviewsSection
          packageId={item._id}
          initialReviews={reviews}
          initialSummary={reviewSummary}
        />
      </div>
    </main>
  );
}
