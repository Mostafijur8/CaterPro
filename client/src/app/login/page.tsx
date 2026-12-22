import type { Metadata } from 'next';
import LoginForm from './LoginForm';
import { getFirstSearchParam, getOAuthErrorMessage, sanitizeRedirect } from '@/app/lib/auth-utils';

export const metadata: Metadata = {
  title: 'Sign In — CaterPro',
  description:
    'Sign in to your CaterPro account to manage bookings, compare quotes, and plan every event detail in one place.',
};

interface LoginPageProps {
  searchParams: Promise<{
    redirect?: string | string[];
    error?: string | string[];
    signedOut?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const redirectTo = sanitizeRedirect(getFirstSearchParam(params.redirect));
  const oauthError = getOAuthErrorMessage(getFirstSearchParam(params.error));
  const signedOut = getFirstSearchParam(params.signedOut) === '1';

  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-b from-orange-50 via-[#fffaf5] to-white px-5 py-12 sm:py-16">
      <LoginForm
        redirectTo={redirectTo}
        initialError={oauthError}
        initialNotice={signedOut ? 'You have been signed out securely.' : null}
      />
    </main>
  );
}
