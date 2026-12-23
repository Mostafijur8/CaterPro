'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';

export default function AdminProfile() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [image, setImage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!session?.user) return;
    const user = session.user as typeof session.user & { phone?: string; address?: string };
    setName(user.name || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setImage(user.image || '');
  }, [session]);

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { data: updatedResult, error: updateError } = await authClient.updateUser({
        name: name.trim(),
        image: image.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      if (updateError) throw new Error(updateError.message || 'Could not update profile');
      if (!updatedResult?.status) throw new Error('Could not update profile');
      await authClient.getSession();
      router.refresh();
      setNotice('Profile updated successfully.');
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  if (isPending) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="h-5 w-40 animate-pulse rounded bg-gray-200" />
        <div className="mt-4 h-10 w-full animate-pulse rounded bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">My Profile</h2>
      </section>

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm ${
            error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {error || notice}
        </div>
      )}

      <form onSubmit={submitProfile} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">
            Full name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3"
            />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Phone
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3"
            />
          </label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">
            Address
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3"
            />
          </label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">
            Profile image URL
            <input
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://example.com/profile.jpg"
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-5 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
