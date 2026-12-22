'use client';

import { type FormEvent, useState } from 'react';

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    const form = new FormData(event.currentTarget);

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
      event.currentTarget.reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-gray-50 px-5 py-16">
      <div className="mx-auto max-w-4xl">
        <section className="rounded-3xl bg-gradient-to-r from-orange-600 to-orange-500 p-8 text-white"><h1 className="text-3xl font-bold">Contact CaterPro</h1><p className="mt-2 text-orange-50">Send us a message and our team will respond.</p></section>
        <form onSubmit={submit} className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">Name<input name="name" required minLength={2} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
            <label className="text-sm font-medium text-gray-700">Email<input name="email" type="email" required className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
            <label className="text-sm font-medium text-gray-700">Phone<input name="phone" className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
            <label className="text-sm font-medium text-gray-700">Subject<input name="subject" required minLength={3} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          </div>
          <label className="mt-4 block text-sm font-medium text-gray-700">Message<textarea name="message" required minLength={10} rows={5} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
          <button type="submit" disabled={loading} className="mt-5 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Sending...' : 'Send Message'}</button>
        </form>
      </div>
    </main>
  );
}
