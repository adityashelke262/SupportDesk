import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  // Keep only the origin, so a trailing slash cannot break the CORS and CSRF checks.
  CLIENT_URL: z
    .url()
    .default('http://localhost:5173')
    .transform((url) => new URL(url).origin),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // Report which variables are wrong, never their values.
  const problems = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}\nSee .env.example`);
}

export const env = Object.freeze({
  ...result.data,
  isProduction: result.data.NODE_ENV === 'production',
  isTest: result.data.NODE_ENV === 'test',
});
