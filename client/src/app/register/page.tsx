import type { Metadata } from 'next';
import RegisterForm from './RegisterForm';
import { getFirstSearchParam, getOAuthErrorMessage, sanitizeRedirect } from '@/app/lib/auth-utils';

export const metadata: Metadata = {
  title: 'Create Your Account — CaterPro',
  description:
    'Create a free CaterPro account to discover trusted caterers, compare curated menus, and book catering for your next event.',
};

interface RegisterPageProps {
  searchParams: Promise<{
    redirect?: string | string[];
    error?: string | string[];
  }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const redirectTo = sanitizeRedirect(getFirstSearchParam(params.redirect));
  const oauthError = getOAuthErrorMessage(getFirstSearchParam(params.error));

  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-b from-orange-50 via-[#fffaf5] to-white px-5 py-12 sm:py-16">
      <RegisterForm redirectTo={redirectTo} initialError={oauthError} />
    </main>
  );
}
