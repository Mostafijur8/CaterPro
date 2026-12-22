import type { Metadata } from 'next';
import LoginForm from './LoginForm';

export const metadata: Metadata = {
  title: 'Sign In — CaterPro',
  description:
    'Sign in to your CaterPro account to manage bookings, compare quotes, and plan every event detail in one place.',
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-b from-orange-50 via-[#fffaf5] to-white px-5 py-12 sm:py-16">
      <LoginForm />
    </main>
  );
}
