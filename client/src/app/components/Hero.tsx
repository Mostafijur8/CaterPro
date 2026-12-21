import Image from 'next/image';
import Link from 'next/link';

const avatarInitials = [
  { initials: 'AR', className: 'from-orange-400 to-rose-400' },
  { initials: 'TS', className: 'from-amber-400 to-orange-500' },
  { initials: 'NK', className: 'from-rose-400 to-pink-500' },
  { initials: 'MR', className: 'from-orange-500 to-amber-400' },
];

export default function Hero() {
  return (
    <section className="relative isolate flex-1 overflow-hidden bg-gradient-to-b from-orange-50 via-[#fffaf5] to-white">
      {/* Decorative background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-28 h-96 w-96 rounded-full bg-orange-200/50 blur-3xl" />
        <div className="absolute -right-24 top-16 h-[30rem] w-[30rem] rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(249,115,22,0.14)_1px,transparent_0)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 pb-20 pt-12 sm:gap-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8 lg:pb-28 lg:pt-20">
        {/* Content */}
        <div className="text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-xs font-semibold text-orange-700 shadow-sm backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
            </span>
            Now booking for 2026 events
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-gray-900 sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Exceptional catering for{' '}
            <span className="relative inline-block whitespace-nowrap text-orange-500">
              unforgettable
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full text-orange-300"
                viewBox="0 0 200 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M2 9C50 3 150 3 198 9"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            events.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg lg:mx-0">
            CaterPro brings trusted caterers, curated menus, and effortless booking together in
            one smart platform — so you can host weddings, corporate events, and celebrations
            without the stress.
          </p>

          <div className="mt-9 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center lg:justify-start">
            <Link
              href="/packages"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-orange-500/30 transition hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-500/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
            >
              Explore Catering Services
              <svg
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>

            <Link
              href="/register"
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-7 py-4 text-sm font-semibold text-gray-800 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:text-orange-600 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
            >
              <svg
                className="h-4 w-4 text-orange-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M19 8v6M22 11h-6" />
              </svg>
              Become a Catering Partner
            </Link>
          </div>

          {/* Trust row */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
            <div className="flex -space-x-2.5" aria-hidden="true">
              {avatarInitials.map((avatar) => (
                <span
                  key={avatar.initials}
                  className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${avatar.className} text-[11px] font-bold text-white ring-2 ring-white`}
                >
                  {avatar.initials}
                </span>
              ))}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-[10px] font-bold text-white ring-2 ring-white">
                1.2k+
              </span>
            </div>

            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center gap-1 text-orange-500 sm:justify-start">
                {Array.from({ length: 5 }).map((_, index) => (
                  <svg key={index} className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.4 4.31a1 1 0 0 0 .95.69h4.53c.97 0 1.37 1.24.59 1.81l-3.67 2.66a1 1 0 0 0-.36 1.12l1.4 4.31c.3.92-.75 1.69-1.54 1.12l-3.66-2.66a1 1 0 0 0-1.18 0l-3.66 2.66c-.79.57-1.84-.2-1.54-1.12l1.4-4.31a1 1 0 0 0-.36-1.12L.58 9.74c-.78-.57-.38-1.81.59-1.81h4.53a1 1 0 0 0 .95-.69l1.4-4.31Z" />
                  </svg>
                ))}
                <span className="ml-1.5 text-sm font-bold text-gray-900">4.9/5</span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                Loved by 1,200+ happy hosts across Bangladesh
              </p>
            </div>
          </div>
        </div>

        {/* Visual */}
        <div className="relative mx-auto w-full max-w-[30rem] lg:max-w-none">
          {/* Glow + pattern */}
          <div
            aria-hidden="true"
            className="absolute -right-6 -top-6 h-56 w-56 rounded-full bg-orange-300/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-amber-200/60 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -right-3 -top-3 h-24 w-24 bg-[radial-gradient(circle,rgba(249,115,22,0.4)_1.5px,transparent_0)] [background-size:12px_12px]"
          />

          {/* Main image */}
          <div className="relative mx-auto aspect-[4/5] w-[88%] overflow-hidden rounded-[2.5rem] border-[6px] border-white bg-orange-100 shadow-2xl shadow-orange-900/20 sm:ml-auto sm:mr-0 sm:w-[82%] lg:w-[88%]">
            <Image
              src="/images/hero-catering.jpg"
              alt="Chef carefully plating a gourmet dish under warm lights"
              fill
              priority
              sizes="(max-width: 1024px) 80vw, 40vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950/35 via-transparent to-transparent" />
          </div>

          {/* Secondary image */}
          <div className="absolute -left-1 bottom-20 hidden w-40 overflow-hidden rounded-3xl border-[5px] border-white bg-orange-50 shadow-xl shadow-orange-900/15 sm:block lg:-left-4 lg:w-48">
            <div className="relative aspect-square">
              <Image
                src="/images/hero-dish.jpg"
                alt="Elegant banquet table with floral centerpieces at a catered event"
                fill
                sizes="192px"
                className="object-cover"
              />
            </div>
          </div>

          {/* Floating card: events */}
          <div className="absolute left-0 top-6 flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-xl shadow-orange-900/10 ring-1 ring-black/5 backdrop-blur sm:left-2 lg:left-0 motion-safe:animate-[float_6s_ease-in-out_infinite]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/30">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4.5" width="18" height="16" rx="3" />
                <path d="M8 2.5v4M16 2.5v4M3 9.5h18M9 15l2 2 4-4" />
              </svg>
            </span>
            <div>
              <p className="text-base font-bold leading-tight text-gray-900">500+ Events</p>
              <p className="text-xs text-gray-500">catered with care</p>
            </div>
          </div>

          {/* Floating card: rating */}
          <div className="absolute -bottom-4 right-0 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-xl shadow-orange-900/10 ring-1 ring-black/5 backdrop-blur sm:right-2 lg:-right-2 motion-safe:animate-[float_7s_ease-in-out_infinite] [animation-delay:1.2s]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-orange-400">
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.4 4.31a1 1 0 0 0 .95.69h4.53c.97 0 1.37 1.24.59 1.81l-3.67 2.66a1 1 0 0 0-.36 1.12l1.4 4.31c.3.92-.75 1.69-1.54 1.12l-3.66-2.66a1 1 0 0 0-1.18 0l-3.66 2.66c-.79.57-1.84-.2-1.54-1.12l1.4-4.31a1 1 0 0 0-.36-1.12L.58 9.74c-.78-.57-.38-1.81.59-1.81h4.53a1 1 0 0 0 .95-.69l1.4-4.31Z" />
              </svg>
            </span>
            <div>
              <p className="text-base font-bold leading-tight text-gray-900">120+ Caterers</p>
              <p className="text-xs text-gray-500">verified partners</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
