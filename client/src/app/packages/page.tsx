'use client';

import { useEffect, useState } from 'react';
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

export default function PackagesPage() {
  const [packages, setPackages] = useState<CateringPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 text-center">
          <p className="mb-3 font-semibold uppercase tracking-widest text-orange-600">
            Discover Our Services
          </p>

          <h1 className="text-4xl font-bold text-gray-900 md:text-5xl">
            Explore Catering Packages
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-gray-600">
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
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((item) => (
              <article
                key={item._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                {item.images?.[0] ? (
                  <img src={item.images[0]} alt={item.name} className="h-52 w-full object-cover" />
                ) : (
                  <div className="flex h-52 items-center justify-center bg-gray-100 text-gray-400">
                    No Image Available
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5">
                  <span className="w-fit rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-600">
                    {item.category}
                  </span>

                  <h2 className="mt-4 text-xl font-bold text-gray-900">{item.name}</h2>

                  <p className="mt-2 line-clamp-3 text-sm text-gray-600">{item.description}</p>

                  <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <div>
                      <p className="text-xs text-gray-500">Price per person</p>
                      <p className="text-xl font-bold text-orange-600">৳{item.pricePerPerson}</p>
                    </div>

                    <p className="text-sm text-gray-500">Min. {item.minGuests} guests</p>
                  </div>

                  <Link
                    href={`/packages/${item._id}`}
                    className="mt-5 block w-full rounded-lg bg-orange-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-orange-700"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
