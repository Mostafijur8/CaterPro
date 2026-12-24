import Link from 'next/link';

export default function PackageNotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffbf7] px-5 py-16 text-center">
      <p className="eyebrow">CaterPro</p>
      <h1 className="text-2xl font-bold text-gray-900">Package Not Found</h1>
      <p className="max-w-md text-sm text-gray-500">
        This package is no longer available or may have been removed.
      </p>
      <Link href="/packages" className="btn btn-primary">
        Back to Packages
      </Link>
    </main>
  );
}
