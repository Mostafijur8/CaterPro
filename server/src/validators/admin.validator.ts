import { z } from 'zod';

export const updateUserRoleSchema = z.object({
  role: z
    .string()
    .trim()
    .toUpperCase()
    .transform((value) => (value === 'USER' ? 'CUSTOMER' : value))
    .pipe(z.enum(['CUSTOMER', 'MANAGER', 'ADMIN'], {
      message: 'Role must be CUSTOMER, MANAGER, or ADMIN',
    })),
});
