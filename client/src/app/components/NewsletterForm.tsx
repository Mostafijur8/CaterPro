'use client';

import { type FormEvent, useState } from 'react';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <form onSubmit={handleSubscribe}>
      <div className="flex flex-col gap-2 rounded-xl bg-white/10 p-2 sm:flex-row">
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
          className="w-full rounded-lg bg-transparent px-4 py-3 text-sm text-white placeholder:text-orange-100/80 focus:outline-none"
        />
        <button type="submit" className="btn shrink-0 bg-stone-900 text-white hover:bg-stone-800">
          Subscribe
        </button>
      </div>
      <p aria-live="polite" className="mt-2 px-1 text-xs text-orange-100">
        {subscribed ? "You're on the list! Watch your inbox for our next update." : 'No spam, ever. Unsubscribe anytime.'}
      </p>
    </form>
  );
}
