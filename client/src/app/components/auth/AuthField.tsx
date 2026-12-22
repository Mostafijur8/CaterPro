'use client';

import { type InputHTMLAttributes, type ReactNode, useState } from 'react';
import { EyeIcon, EyeOffIcon } from './icons';

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string;
  hint?: ReactNode;
  action?: ReactNode;
}

export default function AuthField({
  id,
  label,
  icon,
  error,
  hint,
  action,
  type = 'text',
  ...inputProps
}: AuthFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword && showPassword ? 'text' : type;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-gray-800">
          {label}
        </label>
        {action}
      </div>

      <div className="relative mt-2">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 transition-colors ${
            error ? 'text-red-400' : 'text-gray-400'
          }`}
        >
          {icon}
        </span>

        <input
          id={id}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-[52px] w-full rounded-2xl border bg-gray-50/70 pl-11 text-[15px] text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:bg-white focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${
            isPassword ? 'pr-12' : 'pr-4'
          } ${
            error
              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
              : 'border-gray-200 hover:border-orange-200 focus:border-orange-500 focus:ring-orange-100'
          }`}
          {...inputProps}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 transition hover:text-orange-600 focus:outline-none focus-visible:text-orange-600"
          >
            {showPassword ? (
              <EyeOffIcon className="h-[19px] w-[19px]" />
            ) : (
              <EyeIcon className="h-[19px] w-[19px]" />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <div id={hintId} className="mt-1.5">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
