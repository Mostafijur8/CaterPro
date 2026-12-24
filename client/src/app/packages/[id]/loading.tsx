export default function PackageDetailsLoading() {
  return (
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="container-page" aria-label="Loading package details">
        <div className="h-4 w-36 animate-pulse rounded bg-gray-200" />
        <div className="card mt-6 grid gap-8 p-6 md:grid-cols-2 md:p-8">
          <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-gray-100" />
          <div className="space-y-4">
            <div className="h-6 w-24 animate-pulse rounded-full bg-gray-100" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-gray-100" />
            <div className="h-20 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-gray-100" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-gray-100" />
          </div>
        </div>
      </div>
    </main>
  );
}
