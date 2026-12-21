'use client';

import { FormEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const quickLinks = [
  { label: 'Home', href: '/' },
  { label: 'Catering Packages', href: '/packages' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

const serviceLinks = [
  { label: 'Wedding Catering', href: '/packages' },
  { label: 'Corporate Events', href: '/packages' },
  { label: 'Birthday Parties', href: '/packages' },
  { label: 'Private Dining', href: '/packages' },
];

const contactDetails = [
  {
    label: '123 Gulshan Avenue, Dhaka 1212, Bangladesh',
    href: undefined,
    icon: (
      <>
        <path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  },
  {
    label: '+880 1700-000000',
    href: 'tel:+8801700000000',
    icon: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8 9.8a16 16 0 0 0 6.2 6.2l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
    ),
  },
  {
    label: 'hello@caterpro.com',
    href: 'mailto:hello@caterpro.com',
    icon: (
      <>
        <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
        <path d="m3 6 9 6 9-6" />
      </>
    ),
  },
  {
    label: 'Sat – Thu · 9:00 AM – 9:00 PM',
    href: undefined,
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
];

const socialLinks = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com',
    icon: (
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    ),
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.4" cy="6.6" r="1.1" />
      </>
    ),
  },
  {
    label: 'X (Twitter)',
    href: 'https://x.com',
    icon: (
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.2 22H3l7.3-8.4L1.5 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.4 3.8H5.6L17.8 20Z" />
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com',
    icon: (
      <path d="M4.98 3.5A2.5 2.5 0 1 1 0 3.5a2.5 2.5 0 0 1 4.98 0ZM.5 8h4.46v14H.5V8Zm7.5 0h4.27v1.92h.06c.6-1.13 2.05-2.32 4.22-2.32 4.51 0 5.35 2.97 5.35 6.83V22h-4.46v-6.78c0-1.62-.03-3.7-2.26-3.7-2.26 0-2.61 1.77-2.61 3.59V22H8V8Z" />
    ),
  },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const currentYear = new Date().getFullYear();

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim()) return;

    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="relative isolate mt-auto overflow-hidden bg-gray-950 text-gray-400">
      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[32rem] w-[64rem] -translate-x-1/2 rounded-full bg-orange-500/20 blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-amber-400/10 blur-[110px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-8 pt-12 lg:px-8 lg:pt-16">
        {/* Newsletter */}
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-orange-500 via-orange-500 to-amber-500 p-7 shadow-2xl shadow-orange-500/20 sm:p-10 lg:p-12">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-28 h-72 w-72 rounded-full border-[40px] border-white/10"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white ring-1 ring-inset ring-white/25">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                Newsletter
              </span>

              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Fresh menus, straight to your inbox.
              </h2>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-orange-50">
                Join 2,000+ hosts getting seasonal menus, event planning tips, and
                members-only offers every month.
              </p>
            </div>

            <form onSubmit={handleSubscribe}>
              <div className="flex flex-col gap-2 rounded-2xl bg-white/10 p-2 ring-1 ring-inset ring-white/25 backdrop-blur-sm sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setSubscribed(false);
                  }}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl bg-transparent px-4 py-3 text-sm text-white placeholder:text-orange-100/70 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-gray-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-orange-600 focus:outline-none focus:ring-2 focus:ring-white/60"
                >
                  Subscribe
                </button>
              </div>

              <p
                aria-live="polite"
                className={`mt-2 flex items-center gap-1.5 px-1 text-xs ${
                  subscribed ? 'text-white' : 'text-orange-100/80'
                }`}
              >
                {subscribed ? (
                  <>
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m4 12.5 5 5L20 6.5" />
                    </svg>
                    You&apos;re on the list! Watch your inbox for our next update.
                  </>
                ) : (
                  'No spam, ever. Unsubscribe anytime.'
                )}
              </p>
            </form>
          </div>
        </section>

        {/* Links */}
        <div className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4 lg:pr-8">
            <Link href="/" className="flex items-center gap-3" aria-label="CaterPro home">
              <Image
                src="/caterpro-logo.svg"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 rounded-2xl shadow-lg shadow-orange-500/20"
              />
              <span className="text-2xl font-bold tracking-tight text-white">
                Cater<span className="text-orange-500">Pro</span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-gray-400">
              Crafting unforgettable menus and seamless event experiences for weddings,
              corporate gatherings, and celebrations of every size.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-gray-300 ring-1 ring-inset ring-white/10">
                Halal certified
              </span>
              <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-gray-300 ring-1 ring-inset ring-white/10">
                500+ events served
              </span>
            </div>

            <ul className="mt-7 flex items-center gap-2.5">
              {socialLinks.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`CaterPro on ${social.label}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-gray-400 ring-1 ring-inset ring-white/10 transition hover:-translate-y-0.5 hover:bg-orange-500 hover:text-white hover:ring-orange-500"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      {social.icon}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer quick links" className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Quick Links
            </h3>
            <ul className="mt-5 space-y-3.5">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 text-sm text-gray-400 transition hover:text-orange-400"
                  >
                    {link.label}
                    <span className="translate-x-0 text-xs opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100">
                      &rarr;
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Services */}
          <nav aria-label="Footer services" className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Our Services
            </h3>
            <ul className="mt-5 space-y-3.5">
              {serviceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 text-sm text-gray-400 transition hover:text-orange-400"
                  >
                    {link.label}
                    <span className="translate-x-0 text-xs opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100">
                      &rarr;
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Get in Touch
            </h3>
            <ul className="mt-5 space-y-4">
              {contactDetails.map((item) => (
                <li key={item.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-orange-500 ring-1 ring-inset ring-white/10">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </svg>
                  </span>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="pt-1.5 text-sm text-gray-400 transition hover:text-orange-400"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span className="pt-1.5 text-sm text-gray-400">{item.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Watermark */}
        <div aria-hidden="true" className="relative mt-14 select-none overflow-hidden">
          <p className="bg-gradient-to-b from-white/[0.07] to-transparent bg-clip-text text-center text-[clamp(3.5rem,13vw,11rem)] font-black leading-none tracking-tighter text-transparent">
            CaterPro
          </p>
        </div>

        {/* Bottom bar */}
        <div className="mt-2 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>&copy; {currentYear} CaterPro. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="transition hover:text-orange-400">
              About Us
            </Link>
            <Link href="/contact" className="transition hover:text-orange-400">
              Contact
            </Link>
            <a
              href="#top"
              className="inline-flex items-center gap-1 transition hover:text-orange-400"
            >
              Back to top
              <span aria-hidden="true">&uarr;</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
