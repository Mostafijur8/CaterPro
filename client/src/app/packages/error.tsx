'use client';

import { useEffect } from 'react';

export default function PackagesError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffbf7] px-5 py-16 text-center">
      <p className="eyebrow">CaterPro</p>
      <h1 className="text-2xl font-bold text-gray-900">Could not load packages</h1>
      <p className="max-w-md text-sm text-gray-500">
        We could not fetch the catering packages right now. Please try again.
      </p>
      <button type="button" onClick={() => retry()} className="btn btn-primary">
        Try again
      </button>
    </main>
  );
}
