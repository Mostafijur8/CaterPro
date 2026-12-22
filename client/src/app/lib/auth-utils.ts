const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s()-]+$/;

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 70;
export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15;
export const PHONE_MAX_LENGTH = 24;
export const ADDRESS_MIN_LENGTH = 2;
export const ADDRESS_MAX_LENGTH = 200;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  USER_ALREADY_EXISTS: 'An account with this email already exists. Please sign in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'An account with this email already exists. Please sign in instead.',
  INVALID_EMAIL_OR_PASSWORD: 'Incorrect email or password. Please check your details and try again.',
  INVALID_EMAIL: 'Please enter a valid email address.',
  INVALID_PASSWORD: 'Incorrect email or password. Please check your details and try again.',
  CREDENTIAL_ACCOUNT_NOT_FOUND: 'No account was found with this email. Try creating an account instead.',
  USER_NOT_FOUND: 'No account was found with this email. Try creating an account instead.',
  PASSWORD_TOO_SHORT: 'Use at least 8 characters for your password.',
  PASSWORD_TOO_LONG: 'Your password must be 128 characters or fewer.',
  EMAIL_NOT_VERIFIED: 'Please verify your email address before signing in.',
  FAILED_TO_CREATE_USER: 'We could not create your account right now. Please try again.',
  FAILED_TO_CREATE_SESSION: 'We could not start your session. Please try again.',
  PROVIDER_NOT_FOUND: 'Google sign-in is not available right now. Please use your email instead.',
  TOO_MANY_REQUESTS: 'Too many attempts. Please wait a moment and try again.',
  ROLE_NOT_ALLOWED: 'You cannot choose or change your own role.',
  INVALID_NAME: 'Your name must be between 2 and 70 characters.',
  INVALID_PHONE: 'Enter a valid phone number with 7 to 15 digits.',
  INVALID_ADDRESS: 'Enter your address (2–200 characters).',
  WEAK_PASSWORD: 'Use 8–128 characters with uppercase, lowercase, a number, and a symbol.',
  FIELD_NOT_ALLOWED: 'You cannot change that profile field.',
  ACCOUNT_DEACTIVATED: 'This account has been deactivated. Contact an administrator.',
};

export function getNameValidationError(name: string): string | null {
  const trimmed = name.trim();

  if (!trimmed) return 'Enter your full name.';
  if (trimmed.length < NAME_MIN_LENGTH) return 'Your name must be at least 2 characters.';
  if (trimmed.length > NAME_MAX_LENGTH) return 'Your name must be 70 characters or fewer.';

  return null;
}

export function getEmailValidationError(email: string): string | null {
  const trimmed = email.trim();

  if (!trimmed) return 'Enter your email address.';
  if (trimmed.length > 254 || !EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.';

  return null;
}

export function getPhoneValidationError(phone: string): string | null {
  const trimmed = phone.trim();

  if (!trimmed) return 'Enter your phone number.';
  if (trimmed.length > PHONE_MAX_LENGTH) return 'Your phone number must be 24 characters or fewer.';
  if (!PHONE_PATTERN.test(trimmed)) {
    return 'Enter a valid phone number using digits, spaces, +, -, or parentheses.';
  }

  const digits = trimmed.replace(/\D/g, '');

  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) {
    return 'Enter a valid phone number with 7 to 15 digits.';
  }

  return null;
}

export function getAddressValidationError(address: string): string | null {
  const trimmed = address.trim();

  if (!trimmed) return 'Enter your address or city / area.';
  if (trimmed.length < ADDRESS_MIN_LENGTH) return 'Enter at least 2 characters for your address.';
  if (trimmed.length > ADDRESS_MAX_LENGTH) return 'Your address must be 200 characters or fewer.';

  return null;
}

export const passwordRequirements = [
  {
    id: 'length',
    label: '8–128 characters',
    test: (password: string) => password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
  },
  {
    id: 'case',
    label: 'Uppercase & lowercase letter',
    test: (password: string) => /[a-z]/.test(password) && /[A-Z]/.test(password),
  },
  {
    id: 'number',
    label: 'At least one number',
    test: (password: string) => /\d/.test(password),
  },
  {
    id: 'symbol',
    label: 'At least one symbol',
    test: (password: string) => /[^A-Za-z0-9]/.test(password),
  },
] as const;

export function getPasswordValidationError(password: string): string | null {
  if (!password) return 'Create a password to secure your account.';
  if (password.length < PASSWORD_MIN_LENGTH) return 'Use at least 8 characters for your password.';
  if (password.length > PASSWORD_MAX_LENGTH) return 'Your password must be 128 characters or fewer.';
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return 'Include both uppercase and lowercase letters.';
  }
  if (!/\d/.test(password)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Include at least one special character (for example ! @ # $).';
  }

  return null;
}

export function getPasswordStrengthScore(password: string): 0 | 1 | 2 | 3 | 4 {
  const score = passwordRequirements.filter((requirement) => requirement.test(password)).length;
  return score as 0 | 1 | 2 | 3 | 4;
}

/**
 * Only allow same-site relative paths so the redirect query parameter cannot
 * be used for open redirects.
 */
export function sanitizeRedirect(value: string | null | undefined): string | null {
  if (!value) return null;

  const trimmed = value.trim();

  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (/[\r\n\\]/.test(trimmed)) return null;

  try {
    const url = new URL(trimmed, 'http://caterpro.local');

    if (url.origin !== 'http://caterpro.local') return null;
    if (url.pathname === '/login' || url.pathname === '/register') return null;

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function getDashboardPath(role?: string | null) {
  switch (role?.toUpperCase()) {
    case 'ADMIN':
      return '/dashboard/admin';
    case 'MANAGER':
    case 'CATERING_MANAGER':
      return '/dashboard/manager';
    default:
      return '/dashboard/customer';
  }
}

export function getPostAuthDestination(role?: string | null, redirectTo?: string | null) {
  return sanitizeRedirect(redirectTo) ?? getDashboardPath(role);
}

export function getRegisteredDestination(role?: string | null) {
  return `${getDashboardPath(role)}?registered=1`;
}

export function buildAuthHref(path: '/login' | '/register', redirectTo?: string | null) {
  const safeRedirect = sanitizeRedirect(redirectTo);
  return safeRedirect ? `${path}?redirect=${encodeURIComponent(safeRedirect)}` : path;
}

export function buildLoginRedirect(path: string) {
  return `/login?redirect=${encodeURIComponent(path)}`;
}

export function getFirstSearchParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export function getOAuthErrorMessage(errorCode?: string | null) {
  if (!errorCode) return null;

  const normalized = errorCode.toLowerCase();

  if (normalized === 'access_denied' || normalized.includes('cancel')) {
    return 'Google sign-in was cancelled. You can try again or use your email instead.';
  }

  if (normalized.includes('account_not_linked') || normalized.includes('unable_to_link')) {
    return 'An account with this email already exists. Sign in with your email and password instead.';
  }

  return 'We could not complete Google sign-in. Please try again or use your email instead.';
}

export function isDuplicateEmailError(error: unknown) {
  if (!error || typeof error !== 'object') return false;

  const authError = error as { code?: string; message?: string };

  return (
    authError.code === 'USER_ALREADY_EXISTS' ||
    authError.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' ||
    Boolean(authError.message && /already exists/i.test(authError.message))
  );
}

export function getAuthErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const authError = error as { code?: string; message?: string; status?: number };

    if (authError.code && AUTH_ERROR_MESSAGES[authError.code]) {
      return AUTH_ERROR_MESSAGES[authError.code];
    }

    if (authError.status === 429) {
      return AUTH_ERROR_MESSAGES.TOO_MANY_REQUESTS;
    }

    if (isDuplicateEmailError(error)) {
      return AUTH_ERROR_MESSAGES.USER_ALREADY_EXISTS;
    }

    if (authError.message && /invalid email or password/i.test(authError.message)) {
      return AUTH_ERROR_MESSAGES.INVALID_EMAIL_OR_PASSWORD;
    }
  }

  return fallback;
}
