'use client';

import { type FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthAlert from '@/app/components/auth/AuthAlert';
import AuthField from '@/app/components/auth/AuthField';
import { authClient } from '@/app/lib/auth-client';
import {
  buildAuthHref,
  getAuthErrorMessage,
  getEmailValidationError,
  getPostAuthDestination,
  PASSWORD_MAX_LENGTH,
} from '@/app/lib/auth-utils';
import {
  ArrowRightIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
  SpinnerIcon,
} from '@/app/components/auth/icons';

interface LoginFormProps {
  redirectTo?: string | null;
  initialError?: string | null;
  initialNotice?: string | null;
}

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export default function LoginForm({ redirectTo = null, initialError = null, initialNotice = null }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const isBusy = isSubmitting || isGoogleLoading;

  const clearFieldError = (field: keyof LoginFieldErrors) => {
    setFormError(null);
    setNotice(null);
    setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setFormError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    const nextErrors: LoginFieldErrors = {
      email: getEmailValidationError(trimmedEmail) ?? undefined,
      password: password ? undefined : 'Enter your password.',
    };

    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setIsSubmitting(true);

    try {
      const { data, error } = await authClient.signIn.email({
        email: trimmedEmail.toLowerCase(),
        password,
        rememberMe,
      });

      if (error || !data?.user) {
        setFormError(
          getAuthErrorMessage(
            error,
            'We could not sign you in. Please check your details and try again.',
          ),
        );
        setIsSubmitting(false);
        return;
      }

      router.replace(getPostAuthDestination(data.user.role, redirectTo));
    } catch {
      setFormError('Something went wrong. Please check your connection and try again.');
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isBusy) return;

    setFormError(null);
    setNotice(null);
    setFieldErrors({});
    setIsGoogleLoading(true);

    const destination = getPostAuthDestination(null, redirectTo);
    const errorCallbackURL = buildAuthHref('/login', redirectTo);

    try {
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: destination,
        newUserCallbackURL: destination,
        errorCallbackURL,
      });

      if (error) {
        setFormError(
          getAuthErrorMessage(
            error,
            'We could not start Google sign-in. Please try again or use your email instead.',
          ),
        );
        setIsGoogleLoading(false);
      }
    } catch {
      setFormError('Something went wrong while starting Google sign-in. Please try again.');
      setIsGoogleLoading(false);
    }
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

      {(formError || notice) && (
        <div className="mt-5 space-y-3">
          {formError && <AuthAlert>{formError}</AuthAlert>}
          {notice && <AuthAlert variant="success">{notice}</AuthAlert>}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isBusy}
        className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-gray-200 bg-white px-5 py-3.5 text-sm font-semibold text-gray-800 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/60 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-70 motion-reduce:transition-none"
      >
        {isGoogleLoading ? (
          <>
            <SpinnerIcon className="h-[18px] w-[18px] animate-spin" />
            Connecting to Google...
          </>
        ) : (
          <>
            <GoogleIcon className="h-[18px] w-[18px]" />
            Continue with Google
          </>
        )}
      </button>

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-gray-100" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-gray-100" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthField
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          icon={<MailIcon className="h-[18px] w-[18px]" />}
          error={fieldErrors.email}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError('email');
          }}
          disabled={isBusy}
          required
        />

        <AuthField
          id="login-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          maxLength={PASSWORD_MAX_LENGTH}
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          error={fieldErrors.password}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError('password');
          }}
          disabled={isBusy}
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
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            disabled={isBusy}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-md border border-gray-300 bg-white text-white shadow-sm transition peer-checked:border-orange-500 peer-checked:bg-orange-500 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2 peer-disabled:opacity-60"
          >
            <CheckIcon className="h-3 w-3" strokeWidth={3} />
          </span>
          Keep me signed in
        </label>

        <button
          type="submit"
          disabled={isBusy}
          className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 hover:shadow-xl hover:shadow-orange-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-70 motion-reduce:transition-none"
        >
          {isSubmitting ? (
            <>
              <SpinnerIcon className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRightIcon
                className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                strokeWidth={2.2}
              />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        New to CaterPro?{' '}
        <Link
          href={buildAuthHref('/register', redirectTo)}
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
