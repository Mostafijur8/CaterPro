import type { Metadata } from 'next';
import RegisterForm from './RegisterForm';

export const metadata: Metadata = {
  title: 'Create Your Account — CaterPro',
  description:
    'Create a free CaterPro account to discover trusted caterers, compare curated menus, and book catering for your next event.',
};

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-b from-orange-50 via-[#fffaf5] to-white px-5 py-12 sm:py-16">
      <RegisterForm />
    </main>
  );
}
