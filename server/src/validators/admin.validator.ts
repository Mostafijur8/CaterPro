import { z } from 'zod';

export const updateUserRoleSchema = z.object({
  role: z
    .string()
    .trim()
    .toUpperCase()
    .transform((value) => (value === 'USER' ? 'CUSTOMER' : value))
    .pipe(z.enum(['CUSTOMER', 'MANAGER', 'CATERING_MANAGER', 'ADMIN'], {
      message: 'Role must be CUSTOMER, MANAGER, CATERING_MANAGER, or ADMIN',
    })),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    error: 'isActive must be true or false',
  }),
});
