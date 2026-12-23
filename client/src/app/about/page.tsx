import Image from 'next/image';
import Link from 'next/link';

const stats = [
  { value: '500+', label: 'Events catered' },
  { value: '120+', label: 'Verified catering partners' },
  { value: '2,000+', label: 'Happy hosts served' },
];

const steps = [
  {
    step: '01',
    title: 'Discover',
    text: 'Compare verified catering packages and curated menus for every occasion and budget.',
  },
  {
    step: '02',
    title: 'Book',
    text: 'Submit your event details and track booking progress from your personal dashboard.',
  },
  {
    step: '03',
    title: 'Celebrate',
    text: 'Confirm the service, complete payment, and enjoy a reliable event experience.',
  },
];

export default function AboutPage() {
  return (
    <main className="bg-[#fffbf7] pb-16 sm:pb-20">
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <span className="eyebrow">About CaterPro</span>
          <h1 className="page-heading mt-4">
            Catering made <span className="text-orange-600">simple</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600">
            CaterPro connects customers with trusted catering businesses for weddings, corporate
            events, birthdays, outdoor celebrations, and family gatherings. From curated menus to
            confirmed bookings, everything lives in one place.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/packages" className="btn btn-primary">
              Explore Packages
            </Link>
            <Link href="/contact" className="btn btn-secondary">
              Talk to Our Team
            </Link>
          </div>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-orange-100 bg-orange-50 shadow-lg shadow-orange-900/5">
          <Image
            src="/images/hero-catering.jpg"
            alt="CaterPro chef plating a dish for an event"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </section>

      <section className="container-page">
        <div className="grid gap-4 rounded-2xl bg-stone-900 p-6 text-white sm:grid-cols-3 sm:p-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center sm:text-left">
              <p className="text-3xl font-bold tracking-tight text-orange-400">{stat.value}</p>
              <p className="mt-1 text-sm text-gray-300">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="text-center">
          <span className="eyebrow">How it works</span>
          <h2 className="section-heading mt-3">Three simple steps to a great event</h2>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map((item) => (
            <article key={item.step} className="card flex h-full flex-col p-6">
              <span className="text-sm font-bold text-orange-600">{item.step}</span>
              <h3 className="mt-2 text-lg font-bold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container-page mt-16">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-orange-100 bg-white p-7 shadow-sm sm:flex-row sm:items-center sm:p-9">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">Hosting or catering?</h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-gray-600">
              Whether you are planning your next celebration or growing a catering business, CaterPro
              has the tools for you.
            </p>
          </div>
          <Link href="/register" className="btn btn-primary shrink-0">
            Get Started
          </Link>
        </div>
      </section>
    </main>
  );
}
