import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-[#fffbf7] px-5 py-20 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">Page Not Found</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-gray-500">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link href="/" className="btn btn-primary mt-8">
        Back to Home
      </Link>
    </main>
  );
}
