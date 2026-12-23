import Image from 'next/image';
import Link from 'next/link';

const trustStats = [
  { value: '500+', label: 'Events catered' },
  { value: '120+', label: 'Verified caterers' },
  { value: '4.9/5', label: 'Average rating' },
];

export default function Hero() {
  return (
    <section className="border-b border-orange-100 bg-[#fffbf7]">
      <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div className="text-center lg:text-left">
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
            Now booking for 2026 events
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Exceptional catering for{' '}
            <span className="text-orange-600">unforgettable</span> events.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg lg:mx-0">
            CaterPro brings trusted caterers, curated menus, and effortless booking together in
            one smart platform — so you can host weddings, corporate events, and celebrations
            without the stress.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <Link href="/packages" className="btn btn-primary group">
              Explore Catering Services
              <svg
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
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

            <Link href="/register" className="btn btn-secondary">
              Become a Catering Partner
            </Link>
          </div>

          <ul className="mt-10 grid grid-cols-3 gap-4 border-t border-orange-100 pt-6 text-left">
            {trustStats.map((stat) => (
              <li key={stat.label}>
                <p className="text-2xl font-bold tracking-tight text-gray-900">{stat.value}</p>
                <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">{stat.label}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-orange-100 bg-orange-50 shadow-lg shadow-orange-900/5">
            <Image
              src="/images/hero-catering.jpg"
              alt="Chef carefully plating a gourmet dish under warm lights"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="absolute -bottom-6 left-4 hidden w-44 overflow-hidden rounded-2xl border-4 border-white bg-orange-50 shadow-lg sm:block lg:left-6">
            <div className="relative aspect-square">
              <Image
                src="/images/hero-dish.jpg"
                alt="Elegant banquet table with floral centerpieces at a catered event"
                fill
                sizes="176px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
