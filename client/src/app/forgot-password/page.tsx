import type { Metadata } from 'next';
import PagePlaceholder from '@/app/components/PagePlaceholder';

export const metadata: Metadata = {
  title: 'Forgot Password — CaterPro',
  description: 'Recover access to your CaterPro account.',
};

export default function ForgotPasswordPage() {
  return (
    <PagePlaceholder
      title="Forgot Password"
      description="Password reset is coming soon. For now, contact hello@caterpro.com and we'll help you get back in."
    />
  );
}
