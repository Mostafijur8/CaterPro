'use client';

import { type FormEvent } from 'react';
import Link from 'next/link';
import AuthField from '@/app/components/auth/AuthField';
import {
  ArrowRightIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
} from '@/app/components/auth/icons';

export default function LoginForm() {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Sign-in logic will be added here later.
  };

  return (
    <section
      aria-labelledby="login-heading"
      className="w-full max-w-[34rem] rounded-[2rem] border border-orange-100/80 bg-white/95 p-6 shadow-2xl shadow-orange-900/10 backdrop-blur-sm sm:p-9 xl:p-10"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-700">
        <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
        Member access
      </span>

      <h1
        id="login-heading"
        className="mt-5 text-[1.9rem] font-extrabold leading-tight tracking-tight text-gray-900 sm:text-[2.15rem]"
      >
        Sign in to your account
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-gray-500 sm:text-[15px]">
        Enter your details to access your dashboard and pick up right where you left off.
      </p>

      <button
        type="button"
        className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-gray-200 bg-white px-5 py-3.5 text-sm font-semibold text-gray-800 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/60 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        <GoogleIcon className="h-[18px] w-[18px]" />
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-gray-100" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-gray-100" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          icon={<MailIcon className="h-[18px] w-[18px]" />}
          required
        />

        <AuthField
          id="login-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          action={
            <Link
              href="/forgot-password"
              className="rounded text-xs font-semibold text-orange-600 transition hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
            >
              Forgot password?
            </Link>
          }
          required
        />

        <label
          htmlFor="login-remember"
          className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-gray-600 select-none"
        >
          <input
            id="login-remember"
            name="rememberMe"
            type="checkbox"
            defaultChecked
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-md border border-gray-300 bg-white text-white shadow-sm transition peer-checked:border-orange-500 peer-checked:bg-orange-500 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2"
          >
            <CheckIcon className="h-3 w-3" strokeWidth={3} />
          </span>
          Keep me signed in
        </label>

        <button
          type="submit"
          className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 hover:shadow-xl hover:shadow-orange-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Sign in
          <ArrowRightIcon
            className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            strokeWidth={2.2}
          />
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        New to CaterPro?{' '}
        <Link
          href="/register"
          className="rounded font-semibold text-orange-600 transition hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          Create an account
        </Link>
      </p>

      <p className="mt-5 flex items-center justify-center gap-1.5 border-t border-gray-100 pt-5 text-center text-xs text-gray-400">
        <ShieldCheckIcon className="h-4 w-4 shrink-0 text-orange-500" />
        Your details are encrypted and kept private.
      </p>
    </section>
  );
}
