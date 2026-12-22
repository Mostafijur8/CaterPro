'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthAlert from '@/app/components/auth/AuthAlert';
import AuthField from '@/app/components/auth/AuthField';
import { authClient } from '@/app/lib/auth-client';
import {
  ADDRESS_MAX_LENGTH,
  buildAuthHref,
  getAddressValidationError,
  getAuthErrorMessage,
  getEmailValidationError,
  getNameValidationError,
  getPasswordStrengthScore,
  getPasswordValidationError,
  getPhoneValidationError,
  getPostAuthDestination,
  isDuplicateEmailError,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  passwordRequirements,
  PASSWORD_MAX_LENGTH,
  PHONE_MAX_LENGTH,
} from '@/app/lib/auth-utils';
import {
  ArrowRightIcon,
  CheckIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SpinnerIcon,
  UserIcon,
} from '@/app/components/auth/icons';

interface RegisterFormProps {
  redirectTo?: string | null;
  initialError?: string | null;
}

type RegisterField =
  | 'name'
  | 'email'
  | 'phone'
  | 'address'
  | 'password'
  | 'confirmPassword';

type RegisterFieldErrors = Partial<Record<RegisterField, string>>;

const strengthStyles = [
  { label: 'Too weak', text: 'text-red-500', bar: 'bg-red-400' },
  { label: 'Too weak', text: 'text-red-500', bar: 'bg-red-400' },
  { label: 'Fair', text: 'text-amber-600', bar: 'bg-amber-400' },
  { label: 'Good', text: 'text-orange-600', bar: 'bg-orange-500' },
  { label: 'Strong', text: 'text-emerald-600', bar: 'bg-emerald-500' },
] as const;

export default function RegisterForm({ redirectTo = null, initialError = null }: RegisterFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(initialError);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);
  const isBusy = isSubmitting || isGoogleLoading;

  useEffect(() => {
    if (!redirectPath) return;

    const timer = window.setTimeout(() => {
      router.replace(redirectPath);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [redirectPath, router]);

  const strengthScore = getPasswordStrengthScore(values.password);
  const strength = strengthStyles[strengthScore];

  const updateField = (field: RegisterField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError(null);
    setSuccess(null);
    setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const validate = (): RegisterFieldErrors => {
    const errors: RegisterFieldErrors = {};

    const nameError = getNameValidationError(values.name);
    if (nameError) errors.name = nameError;

    const emailError = getEmailValidationError(values.email);
    if (emailError) errors.email = emailError;

    const phoneError = getPhoneValidationError(values.phone);
    if (phoneError) errors.phone = phoneError;

    const addressError = getAddressValidationError(values.address);
    if (addressError) errors.address = addressError;

    const passwordError = getPasswordValidationError(values.password);
    if (passwordError) errors.password = passwordError;

    if (!values.confirmPassword) {
      errors.confirmPassword = 'Re-enter your password to confirm it.';
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setFormError(null);
    setSuccess(null);

    const nextErrors = validate();
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);

    try {
      const { data, error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        phone: values.phone.trim(),
        address: values.address.trim(),
      });

      if (error || !data?.user) {
        const message = getAuthErrorMessage(
          error,
          'We could not create your account. Please try again.',
        );

        if (isDuplicateEmailError(error)) {
          setFieldErrors((current) => ({ ...current, email: message }));
        } else {
          setFormError(message);
        }

        setIsSubmitting(false);
        return;
      }

      setSuccess(
        redirectTo
          ? 'Your account has been created successfully. Redirecting you now...'
          : 'Your account has been created successfully. Redirecting to your dashboard...',
      );
      setRedirectPath(getPostAuthDestination(data.user.role, redirectTo));
    } catch {
      setFormError('Something went wrong. Please check your connection and try again.');
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (isBusy) return;

    setFormError(null);
    setSuccess(null);
    setFieldErrors({});
    setIsGoogleLoading(true);

    const destination = getPostAuthDestination(null, redirectTo);
    const errorCallbackURL = buildAuthHref('/register', redirectTo);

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
            'We could not start Google sign-up. Please try again or use your email instead.',
          ),
        );
        setIsGoogleLoading(false);
      }
    } catch {
      setFormError('Something went wrong while starting Google sign-up. Please try again.');
      setIsGoogleLoading(false);
    }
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

      {(formError || success) && (
        <div className="mt-5 space-y-3">
          {formError && <AuthAlert>{formError}</AuthAlert>}
          {success && <AuthAlert variant="success">{success}</AuthAlert>}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignUp}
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
            Sign up with Google
          </>
        )}
      </button>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-gray-100" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-400">
          or sign up with email
        </span>
        <span className="h-px flex-1 bg-gray-100" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthField
          id="register-name"
          name="name"
          type="text"
          label="Full name"
          placeholder="e.g. Ayesha Rahman"
          autoComplete="name"
          minLength={NAME_MIN_LENGTH}
          maxLength={NAME_MAX_LENGTH}
          icon={<UserIcon className="h-[18px] w-[18px]" />}
          error={fieldErrors.name}
          value={values.name}
          onChange={(event) => updateField('name', event.target.value)}
          disabled={isBusy}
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
          error={fieldErrors.email}
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          disabled={isBusy}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField
            id="register-phone"
            name="phone"
            type="tel"
            label="Phone number"
            placeholder="+880 17 0000 0000"
            autoComplete="tel"
            inputMode="tel"
            maxLength={PHONE_MAX_LENGTH}
            icon={<PhoneIcon className="h-[18px] w-[18px]" />}
            error={fieldErrors.phone}
            value={values.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            disabled={isBusy}
            required
          />

          <AuthField
            id="register-address"
            name="address"
            type="text"
            label="Address / City"
            placeholder="e.g. Dhanmondi, Dhaka"
            autoComplete="street-address"
            maxLength={ADDRESS_MAX_LENGTH}
            icon={<MapPinIcon className="h-[18px] w-[18px]" />}
            error={fieldErrors.address}
            value={values.address}
            onChange={(event) => updateField('address', event.target.value)}
            disabled={isBusy}
            required
          />
        </div>

        <AuthField
          id="register-password"
          name="password"
          type="password"
          label="Password"
          placeholder="Create a strong password"
          autoComplete="new-password"
          minLength={8}
          maxLength={PASSWORD_MAX_LENGTH}
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          error={fieldErrors.password}
          hint={
            values.password ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-400">Password strength</span>
                  <span className={`shrink-0 text-xs font-semibold ${strength.text}`}>
                    {strength.label}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        step <= strengthScore ? strength.bar : 'bg-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {passwordRequirements.map((requirement) => {
                    const met = requirement.test(values.password);

                    return (
                      <li
                        key={requirement.id}
                        className={`flex items-start gap-1.5 text-[11px] leading-snug ${
                          met ? 'text-emerald-600' : 'text-gray-400'
                        }`}
                      >
                        <span
                          className={`mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                            met
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {met && <CheckIcon className="h-2.5 w-2.5" strokeWidth={3.5} />}
                        </span>
                        {requirement.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <span className="text-xs text-gray-400">
                Use 8–128 characters with upper &amp; lowercase letters, a number, and a symbol.
              </span>
            )
          }
          value={values.password}
          onChange={(event) => updateField('password', event.target.value)}
          disabled={isBusy}
          required
        />

        <AuthField
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          icon={<LockIcon className="h-[18px] w-[18px]" />}
          error={fieldErrors.confirmPassword}
          hint={
            values.confirmPassword ? (
              values.confirmPassword === values.password ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
                  Passwords match
                </span>
              ) : (
                <span className="text-xs font-medium text-red-500">
                  Passwords do not match yet.
                </span>
              )
            ) : undefined
          }
          value={values.confirmPassword}
          onChange={(event) => updateField('confirmPassword', event.target.value)}
          disabled={isBusy}
          required
        />

        <button
          type="submit"
          disabled={isBusy}
          className="group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 hover:shadow-xl hover:shadow-orange-500/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-70 motion-reduce:transition-none"
        >
          {isSubmitting ? (
            <>
              <SpinnerIcon className="h-4 w-4 animate-spin" />
              {success ? 'Account created' : 'Creating account...'}
            </>
          ) : (
            <>
              Create account
              <ArrowRightIcon
                className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                strokeWidth={2.2}
              />
            </>
          )}
        </button>

        <p className="rounded-xl bg-orange-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-orange-800/80">
          <ShieldCheckIcon className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-orange-500" />
          New accounts start with a Customer role. Catering Manager access is granted only through
          the Admin approval process.
        </p>
      </form>

      <p className="mt-5 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link
          href={buildAuthHref('/login', redirectTo)}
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
