import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WsAdapter } from '@nestjs/platform-ws';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { AppModule } from './app.module';
import { loadEnv, validateProductionEnv } from './config/env';
import { mountOperationalRouters } from './operations/mount-operations';
import { setRedisServiceBridge } from './operations/services/cacheService.js';
import { setRealtimeGatewayBridge } from './operations/services/wsHub.js';
import { RealtimeGateway } from './realtime/realtime.module';
import { RedisService } from './redis/redis.module';

export async function createBuktramcoNestApp(): Promise<INestApplication> {
  const env = loadEnv();
  validateProductionEnv(env);

  const logger = pino({
    level: env.logLevel,
    redact: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.newPassword',
      'req.body.refreshToken',
      'req.body.otpCode',
    ],
  });

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    logger: env.isTestRun ? false : ['error', 'warn', 'log'],
  });

  app.useWebSocketAdapter(new WsAdapter(app));
  app.use(pinoHttp({ logger }));
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin(origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (/^https:\/\/buktramco[a-z0-9-]*\.onrender\.com$/i.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  });

  app.setGlobalPrefix('api/v1');

  // Mount all BUKTRAMCO operational routers on both /api/* and /api/v1/*
  mountOperationalRouters(app);

  if (!env.isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('BUKTRAMCO EV Taxi — Mobility OS API')
      .setDescription('NestJS Modular Monolith API (TypeScript + Drizzle ORM + Redis + BullMQ)')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  app.enableShutdownHooks();

  // Bridge operational Redis & WebSocket calls directly into NestJS services (single shared instance)
  setRedisServiceBridge(app.get(RedisService));
  setRealtimeGatewayBridge(app.get(RealtimeGateway));

  return app;
}
