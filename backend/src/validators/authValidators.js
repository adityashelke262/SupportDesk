import { z } from 'zod';

export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email'));

export const name = z.string().trim().min(2, 'Must be at least 2 characters').max(80);

export const newPassword = z
  .string()
  .min(8, 'Must be at least 8 characters')
  .regex(/[a-z]/i, 'Must contain a letter')
  .regex(/\d/, 'Must contain a number')
  // bcrypt ignores everything after 72 bytes, so longer passwords would be misleading.
  .refine((value) => Buffer.byteLength(value) <= 72, 'Must be at most 72 bytes');

// Unlisted fields such as "role" are dropped, so nobody can register as an admin.
export const registerSchema = z.object({ name, email, password: newPassword });

export const updateProfileSchema = z.strictObject({ name });

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1, 'Enter your current password').max(200),
  newPassword,
});

// Login does not repeat the password rules; a wrong password is simply wrong.
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(200),
});
