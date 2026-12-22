export type AppRole = 'CUSTOMER' | 'MANAGER' | 'CATERING_MANAGER' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  phone?: string;
  address?: string;
  image?: string | null;
  emailVerified?: boolean;
}

/**
 * Normalizes role values coming from Better Auth / MongoDB.
 * `USER` is accepted as an alias for `CUSTOMER` to keep the API aligned with
 * the assignment role naming while preserving the existing frontend roles.
 */
export function normalizeRole(role: unknown): AppRole {
  const value = typeof role === 'string' ? role.trim().toUpperCase() : '';

  if (value === 'ADMIN') return 'ADMIN';
  if (value === 'MANAGER' || value === 'CATERING_MANAGER') return 'MANAGER';

  return 'CUSTOMER';
}
