export function PackagesGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3" aria-label="Loading packages">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="card overflow-hidden">
          <div className="aspect-[4/3] animate-pulse bg-gray-100" />
          <div className="space-y-3 p-3 sm:p-5">
            <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
            <div className="h-6 w-3/4 animate-pulse rounded bg-gray-100" />
            <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-10 w-full animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PackagesPageSkeleton() {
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
        <PackagesGridSkeleton />
      </div>
    </main>
  );
}
