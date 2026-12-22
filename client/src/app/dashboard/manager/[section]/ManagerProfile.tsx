'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';

export default function ManagerProfile() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [businessImage, setBusinessImage] = useState('');
  const [image, setImage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!session?.user) return;
    const user = session.user as typeof session.user & {
      phone?: string; address?: string; businessName?: string;
      businessDescription?: string; businessImage?: string;
    };
    setName(user.name || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setBusinessName(user.businessName || '');
    setBusinessDescription(user.businessDescription || '');
    setBusinessImage(user.businessImage || '');
    setImage(user.image || '');
  }, [session]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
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
        businessName: businessName.trim(),
        businessDescription: businessDescription.trim(),
        businessImage: businessImage.trim(),
      });
      if (updateError) throw new Error(updateError.message || 'Could not update manager profile');
      if (!updatedResult?.status) throw new Error('Could not update manager profile');
      await authClient.getSession();
      router.refresh();
      setNotice('Manager profile updated successfully.');
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  if (isPending) return <p className="p-6 text-sm text-gray-500">Loading profile...</p>;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:p-8"><p className="text-sm font-medium text-orange-100">Manager Dashboard</p><h2 className="mt-1 text-2xl font-bold sm:text-3xl">Business & Profile</h2></section>
      {(error || notice) && <div role={error ? 'alert' : 'status'} className={`rounded-xl border p-4 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{error || notice}</div>}
      <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">Personal name<input value={name} onChange={(event) => setName(event.target.value)} required className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          <label className="text-sm font-medium text-gray-700">Phone<input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Address<input value={address} onChange={(event) => setAddress(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          <label className="text-sm font-medium text-gray-700">Business name<input value={businessName} onChange={(event) => setBusinessName(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          <label className="text-sm font-medium text-gray-700">Business image URL<input type="url" value={businessImage} onChange={(event) => setBusinessImage(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Business description<textarea value={businessDescription} onChange={(event) => setBusinessDescription(event.target.value)} rows={4} maxLength={2000} className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2" /></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Profile image URL<input type="url" value={image} onChange={(event) => setImage(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-gray-200 px-3" /></label>
        </div>
        <button type="submit" disabled={saving} className="mt-5 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving...' : 'Save Profile'}</button>
      </form>
    </div>
  );
}
