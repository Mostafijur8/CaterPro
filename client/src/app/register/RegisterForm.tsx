'use client';

import { type FormEvent, useState } from 'react';
import Link from 'next/link';
import AuthField from '@/app/components/auth/AuthField';
import {
  ArrowRightIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
  UserIcon,
} from '@/app/components/auth/icons';

function getPasswordStrength(password: string): { score: 1 | 2 | 3 | 4; label: string; text: string; bar: string } {
  let points = 0;

  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  if (points <= 1) return { score: 1, label: 'Too weak', text: 'text-red-500', bar: 'bg-red-400' };
  if (points === 2) return { score: 2, label: 'Fair', text: 'text-amber-600', bar: 'bg-amber-400' };
  if (points === 3) return { score: 3, label: 'Good', text: 'text-orange-600', bar: 'bg-orange-500' };
  return { score: 4, label: 'Strong', text: 'text-emerald-600', bar: 'bg-emerald-500' };
}

export default function RegisterForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const strength = getPasswordStrength(password);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Sign-up logic will be added here later.
  };

  return (
    <section
      aria-labelledby="register-heading"
      className="w-full max-w-[34rem] rounded-[2rem] border border-orange-100/80 bg-white/95 p-6 shadow-2xl shadow-orange-900/10 backdrop-blur-sm sm:p-9 xl:p-10"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-700">
        <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
        Create your free account
      </span>

      <h1
        id="register-heading"
        className="mt-5 text-[1.9rem] font-extrabold leading-tight tracking-tight text-gray-900 sm:text-[2.15rem]"
      >
        Create your account
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-gray-500 sm:text-[15px]">
        Tell us a little about you and start planning your next unforgettable event.
      </p>

      <button
        type="button"
        className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-gray-200 bg-white px-5 py-3.5 text-sm font-semibold text-gray-800 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/60 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        <GoogleIcon className="h-[18px] w-[18px]" />
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-gray-100" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">
          or sign up with email
        </span>
        <span className="h-px flex-1 bg-gray-100" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="register-name"
          name="name"
          type="text"
          label="Full name"
          placeholder="e.g. Ayesha Rahman"
          autoComplete="name"
          maxLength={70}
          icon={<UserIcon className="h-[18px] w-[18px]" />}
          required
        />

        <AuthField
          id="register-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          icon={<MailIcon className="h-[18px] w-[18px]" />}
          required
        />

        <AuthField
          id="register-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Create a strong password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          hint={
            password ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-400">
                    8+ characters with a letter and a number.
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${strength.text}`}>
                    {strength.label}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        step <= strength.score ? strength.bar : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <span className="text-xs text-gray-400">
                Use 8+ characters with at least one letter and one number.
              </span>
            )
          }
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        <AuthField
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          hint={
            confirmPassword && confirmPassword === password ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
                Passwords match
              </span>
            ) : undefined
          }
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />

        <button
          type="submit"
          className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 hover:shadow-xl hover:shadow-orange-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Create account
          <ArrowRightIcon
            className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            strokeWidth={2.2}
          />
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link
          href="/login"
          className="rounded font-semibold text-orange-600 transition hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-4 flex items-center justify-center gap-1.5 border-t border-gray-100 pt-4 text-center text-xs text-gray-400">
        <ShieldCheckIcon className="h-4 w-4 shrink-0 text-orange-500" />
        Free to join — no credit card required.
      </p>
    </section>
  );
}
