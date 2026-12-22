'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface CateringPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems?: string[];
  additionalInfo?: string;
}

interface PackageResponse {
  success: boolean;
  data: CateringPackage;
  message?: string;
}

export default function PackageDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [item, setItem] = useState<CateringPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error('API URL is not configured');
        }

        const response = await fetch(`${apiUrl}/api/packages/${id}`);

        if (!response.ok) {
          throw new Error(response.status === 404 ? 'Package not found' : 'Failed to load package');
        }

        const result: PackageResponse = await response.json();

        if (!result.success) {
          throw new Error(result.message || 'Something went wrong');
        }

        setItem(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchPackage();
  }, [id]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Loading package details...
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5">
        <h1 className="text-2xl font-bold">Package Not Found</h1>
        <p className="text-gray-600">{error}</p>
        <Link href="/packages" className="rounded-lg bg-orange-600 px-5 py-3 text-white">
          Back to Packages
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/packages" className="font-medium text-orange-600 hover:underline">
          ← Back to Packages
        </Link>

        <div className="mt-8 grid gap-10 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          <div>
            {item.images?.[0] ? (
              <img
                src={item.images[0]}
                alt={item.name}
                className="h-80 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-80 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                No Image Available
              </div>
            )}
          </div>

          <div>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-600">
              {item.category}
            </span>

            <h1 className="mt-5 text-3xl font-bold text-gray-900">{item.name}</h1>

            <p className="mt-5 leading-7 text-gray-600">{item.description}</p>

            {item.menuItems && item.menuItems.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-bold text-gray-900">Included Menu Items</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {item.menuItems.map((menuItem) => (
                    <li key={menuItem} className="flex items-start gap-2 text-gray-600">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      {menuItem}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.additionalInfo && (
              <div className="mt-8">
                <h2 className="text-xl font-bold text-gray-900">Additional Information</h2>
                <p className="mt-2 whitespace-pre-line leading-7 text-gray-600">
                  {item.additionalInfo}
                </p>
              </div>
            )}

            <div className="mt-8 rounded-xl bg-orange-50 p-5">
              <p className="text-sm text-gray-600">Price Per Person</p>
              <p className="mt-1 text-3xl font-bold text-orange-600">৳{item.pricePerPerson}</p>

              <p className="mt-3 text-sm text-gray-600">Minimum Guests: {item.minGuests}</p>
            </div>

            <button
              disabled
              className="mt-8 w-full cursor-not-allowed rounded-xl bg-gray-400 px-6 py-4 font-semibold text-white"
              title="Booking feature is coming next"
            >
              Booking Coming Soon
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
