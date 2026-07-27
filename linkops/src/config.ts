import dotenv from 'dotenv';
import { z } from 'zod';

// Load .env file for local development
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

const parseResult = envSchema.safeParse(process.env);

if (!parseResult.success) {
  console.error('[FATAL] Invalid environment configuration:');
  console.error(JSON.stringify(parseResult.error.format(), null, 2));
  process.exit(1);
}

export const config = parseResult.data;

// Announce startup environment configuration safely (without secrets)
console.log(
  JSON.stringify({
    event: 'startup',
    environment: config.NODE_ENV,
    port: config.PORT,
    log_level: config.LOG_LEVEL,
  })
);
