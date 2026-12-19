const DEV_JWT_FALLBACK = 'buktramco-dev-secret-change-in-production';

export interface AppEnv {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  isTestRun: boolean;
  jwtSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  corsOrigin: string;
  databaseUrl: string;
  redisUrl: string;
  paymongoWebhookSecret: string;
  mayaWebhookSecret: string;
  webhookReplayWindowSec: number;
  allowDemoSwitch: boolean;
  logLevel: string;
}

export function loadEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isTestRun =
    nodeEnv === 'test' ||
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    process.execArgv.includes('--test');

  return {
    port: Number(process.env.PORT || 4000),
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isTestRun,
    jwtSecret: (process.env.JWT_SECRET || DEV_JWT_FALLBACK).trim(),
    jwtAccessExpiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m').trim(),
    jwtRefreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d').trim(),
    corsOrigin:
      process.env.CORS_ORIGIN ||
      'http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176',
    databaseUrl: isTestRun ? '' : (process.env.DATABASE_URL || '').trim(),
    redisUrl: isTestRun ? '' : (process.env.REDIS_URL || '').trim(),
    paymongoWebhookSecret: (process.env.PAYMONGO_WEBHOOK_SECRET || '').trim(),
    mayaWebhookSecret: (process.env.MAYA_WEBHOOK_SECRET || '').trim(),
    webhookReplayWindowSec: Number(process.env.WEBHOOK_REPLAY_WINDOW_SEC || 300),
    allowDemoSwitch: isTestRun ? true : process.env.ALLOW_DEMO_SWITCH === 'true',
    logLevel: (process.env.LOG_LEVEL || (isTestRun ? 'silent' : 'info')).trim(),
  };
}

export function validateProductionEnv(env: AppEnv): void {
  if (!env.isProduction) return;
  if (!env.jwtSecret || env.jwtSecret === DEV_JWT_FALLBACK || env.jwtSecret.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET must be set to a cryptographically strong string (>= 32 characters) in production.',
    );
  }
}
