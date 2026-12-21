import { Router } from 'express';
import { cacheStats } from '../services/cacheService.js';
import { getIntegrationStatus } from '../services/otpDelivery.js';
import { getStorageMode } from '../services/store.js';
import { getWebSocketStats } from '../services/wsHub.js';

const router = Router();
const startedAt = Date.now();

router.head('/', (_req, res) => {
  res.status(200).end();
});

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'buktramco-ev-taxi-api',
    release: process.env.RENDER_GIT_COMMIT?.slice(0, 7) || null,
    storageMode: getStorageMode(),
    postgisReady: true,
    ws: getWebSocketStats(),
    cache: cacheStats(),
    integrations: getIntegrationStatus(),
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  });
});

export default router;
