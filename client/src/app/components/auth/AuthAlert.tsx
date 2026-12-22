import type { ReactNode } from 'react';
import { AlertCircleIcon, CheckCircleIcon, InfoIcon } from './icons';

type AuthAlertVariant = 'error' | 'success' | 'info';

interface AuthAlertProps {
  variant?: AuthAlertVariant;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<AuthAlertVariant, { container: string; icon: string }> = {
  error: {
    container: 'border-red-200 bg-red-50 text-red-700',
    icon: 'text-red-500',
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: 'text-emerald-500',
  },
  info: {
    container: 'border-orange-200 bg-orange-50 text-orange-800',
    icon: 'text-orange-500',
  },
};

export default function AuthAlert({ variant = 'error', children, className = '' }: AuthAlertProps) {
  const styles = variantStyles[variant];
  const Icon = variant === 'success' ? CheckCircleIcon : variant === 'info' ? InfoIcon : AlertCircleIcon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium leading-relaxed ${styles.container} ${className}`}
    >
      <Icon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${styles.icon}`} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
