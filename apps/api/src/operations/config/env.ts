import dotenv from 'dotenv';
import path from 'node:path';

const backendRoot = path.resolve(__dirname, '../../..');
const repoRoot = path.resolve(backendRoot, '../..');
const isTestRun = process.env.NODE_ENV === 'test'
  || Boolean(process.env.NODE_TEST_CONTEXT)
  || process.execArgv.includes('--test');

// Load root .env first, then backend/.env overrides if present
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(backendRoot, '.env'), override: true });

const DEV_JWT_FALLBACK = 'buktramco-dev-secret-change-in-production';
const nodeEnv = process.env.NODE_ENV || 'development';
const allowDemoSwitch = isTestRun ? true : process.env.ALLOW_DEMO_SWITCH === 'true';

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv,
  isProduction: nodeEnv === 'production',
  jwtSecret: (process.env.JWT_SECRET || DEV_JWT_FALLBACK).trim(),
  jwtAccessExpiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m').trim(),
  jwtRefreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d').trim(),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176',
  allowDemoSwitch,
  allowAuditLogClear: isTestRun || (nodeEnv !== 'production' && allowDemoSwitch),
  supabaseUrl: isTestRun ? '' : (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: isTestRun ? '' : (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: isTestRun ? '' : (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  redisUrl: isTestRun ? '' : (process.env.REDIS_URL || '').trim(),
  paymongoWebhookSecret: (process.env.PAYMONGO_WEBHOOK_SECRET || '').trim(),
  mayaWebhookSecret: (process.env.MAYA_WEBHOOK_SECRET || '').trim(),
  webhookReplayWindowSec: Number(process.env.WEBHOOK_REPLAY_WINDOW_SEC || 300),
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  resendFromEmail: (process.env.RESEND_FROM_EMAIL || 'BUKTRAMCO <onboarding@resend.dev>').trim(),
  semaphoreApiKey: (process.env.SEMAPHORE_API_KEY || '').trim(),
  requireRegistrationOtp: process.env.REQUIRE_REGISTRATION_OTP === 'true',
  logLevel: (process.env.LOG_LEVEL || (isTestRun ? 'silent' : 'info')).trim(),
  isTestRun,
  backendRoot,
};

/**
 * Fails fast on boot when running in production with insecure secrets.
 */
export function validateProductionEnv(targetEnv: Partial<typeof env> = env) {
  if (!targetEnv.isProduction) return;
  if (!targetEnv.jwtSecret || targetEnv.jwtSecret === DEV_JWT_FALLBACK || targetEnv.jwtSecret.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET must be set to a cryptographically strong string (>= 32 characters) in production.',
    );
  }
}
