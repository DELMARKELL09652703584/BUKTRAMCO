import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(backendRoot, '..');
const isTestRun = process.env.NODE_ENV === 'test'
  || Boolean(process.env.NODE_TEST_CONTEXT)
  || process.execArgv.includes('--test');

// Load root .env first, then backend/.env overrides if present
if (!isTestRun) {
  dotenv.config({ path: path.join(repoRoot, '.env') });
  dotenv.config({ path: path.join(backendRoot, '.env'), override: true });
}
const production = process.env.NODE_ENV === 'production';
if (production && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32
    || process.env.JWT_SECRET.trim() === 'buktramco-dev-secret-change-in-production'
    || process.env.PAYMENT_ENCRYPTION_KEY?.trim() === process.env.JWT_SECRET.trim()
    || !process.env.PAYMENT_ENCRYPTION_KEY || process.env.PAYMENT_ENCRYPTION_KEY.trim().length < 32
    || !process.env.SUPABASE_URL?.startsWith('https://') || !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())) {
  throw new Error('Configure production signing and encryption keys and HTTPS Supabase storage before startup.');
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'buktramco-dev-secret-change-in-production',
  paymentEncryptionKey: (process.env.PAYMENT_ENCRYPTION_KEY || '').trim(),
  corsOrigin: process.env.CORS_ORIGIN || (production ? '' : 'http://localhost:5173,http://localhost:5174,http://localhost:5176'),
  allowDemoSwitch: !production && (isTestRun || process.env.ALLOW_DEMO_SWITCH === 'true'),
  supabaseUrl: isTestRun ? '' : (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: isTestRun ? '' : (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: isTestRun ? '' : (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  mobileOrigin: (process.env.MOBILE_ORIGIN || '').trim(),
  paymongoSecretKey: isTestRun ? '' : (process.env.PAYMONGO_SECRET_KEY || '').trim(),
  paymongoWebhookSecret: (process.env.PAYMONGO_WEBHOOK_SECRET || '').trim(),
  mayaWebhookSecret: (process.env.MAYA_WEBHOOK_SECRET || '').trim(),
  resendApiKey: isTestRun ? '' : (process.env.RESEND_API_KEY || '').trim(),
  resendFromEmail: (process.env.RESEND_FROM_EMAIL || 'BUKTRAMCO <onboarding@resend.dev>').trim(),
  semaphoreApiKey: isTestRun ? '' : (process.env.SEMAPHORE_API_KEY || '').trim(),
  requireRegistrationOtp: process.env.REQUIRE_REGISTRATION_OTP === 'true',
  isTestRun,
  backendRoot,
};

// Existing standalone services do not automatically pick up Blueprint env changes.
const renderPortals = new Set([
  'https://buktramco-admin.onrender.com',
  'https://buktramco-dispatch.onrender.com',
  'https://buktramco-user-driver.onrender.com',
]);

export function originAllowed(origin) {
  if (!origin) return true;
  const origins = env.corsOrigin.split(',').map(s => s.trim()).filter(Boolean);
  if (env.nodeEnv === 'production' && !origin.startsWith('https://')) return false;
  if (env.nodeEnv === 'production' && process.env.RENDER_EXTERNAL_HOSTNAME === 'buktramco-api.onrender.com'
      && renderPortals.has(origin)) return true;
  return origins.includes(origin) || origin === env.mobileOrigin
    || (env.nodeEnv !== 'production' && origins.includes('*'));
}
