import { createBuktramcoNestApp } from './app.factory';
import { loadEnv } from './config/env';

async function bootstrap() {
  const env = loadEnv();
  const app = await createBuktramcoNestApp();
  await app.listen(env.port, '0.0.0.0');
  console.log(`[BUKTRAMCO NestJS API] REST (/api, /api/v1), Docs (/api/docs) & WebSocket (/ws) running on port ${env.port}`);
}

bootstrap();
