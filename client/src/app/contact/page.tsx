'use client';

import { type FormEvent, useState } from 'react';

const contactInfo = [
  { label: 'Visit us', value: '123 Gulshan Avenue, Dhaka 1212, Bangladesh' },
  { label: 'Call us', value: '+880 1700-000000' },
  { label: 'Email us', value: 'hello@caterpro.com' },
  { label: 'Opening hours', value: 'Sat – Thu · 9:00 AM – 9:00 PM' },
];

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          subject: form.get('subject'),
          message: form.get('message'),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not send message');
      setSuccess('Your message has been sent successfully.');
      formElement.reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <span className="eyebrow">Contact us</span>
          <h1 className="page-heading mt-4">
            Let&apos;s plan your <span className="text-orange-600">next event</span>
          </h1>
          <p className="mt-3 text-base leading-relaxed text-gray-600">
            Send us a message and our team will respond as soon as possible.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <aside className="card h-fit p-6">
            <h2 className="text-lg font-bold text-gray-900">Contact information</h2>
            <ul className="mt-5 space-y-5">
              {contactInfo.map((item) => (
                <li key={item.label}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">{item.label}</p>
                  <p className="mt-1 text-sm text-gray-700">{item.value}</p>
                </li>
              ))}
            </ul>
          </aside>

          <form onSubmit={submit} className="card p-6 sm:p-8">
            {error && (
              <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                {success}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-gray-700">
                Name
                <input name="name" required minLength={2} className="input mt-1.5 font-normal" />
              </label>
              <label className="text-sm font-semibold text-gray-700">
                Email
                <input name="email" type="email" required className="input mt-1.5 font-normal" />
              </label>
              <label className="text-sm font-semibold text-gray-700">
                Phone
                <input name="phone" className="input mt-1.5 font-normal" />
              </label>
              <label className="text-sm font-semibold text-gray-700">
                Subject
                <input name="subject" required minLength={3} className="input mt-1.5 font-normal" />
              </label>
            </div>
            <label className="mt-4 block text-sm font-semibold text-gray-700">
              Message
              <textarea name="message" required minLength={10} rows={5} className="input mt-1.5 h-auto w-full py-2.5 font-normal" />
            </label>
            <button type="submit" disabled={loading} className="btn btn-primary mt-5">
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
