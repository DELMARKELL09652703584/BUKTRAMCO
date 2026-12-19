import pino from 'pino';
import pinoHttp from 'pino-http';
import crypto from 'node:crypto';
import { env } from './env.js';

export const logger = pino({
  level: env.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.newPassword',
      'req.body.token',
      'req.body.refreshToken',
      'req.body.otpCode',
      'req.body.code',
      '*.password',
      '*.passwordHash',
      '*.jwtSecret',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'buktramco-api',
    env: env.nodeEnv,
  },
});

export const requestLogger = pinoHttp({
  logger,
  genReqId(req) {
    return req.headers['x-request-id'] || crypto.randomUUID();
  },
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        url: req.url?.split('?')[0],
        remoteAddress: req.remoteAddress,
      };
    },
    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
});
