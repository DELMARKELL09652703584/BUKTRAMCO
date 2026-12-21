import { Router } from 'express';
import { cacheStats } from '../services/cacheService';
import { getIntegrationStatus } from '../services/otpDelivery';
import { getStorageMode } from '../services/store';
import { getWebSocketStats } from '../services/wsHub';

const router = Router();
const startedAt = Date.now();

router.head('/', (_req, res) => {
  res.status(200).end();
});

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'buktramco-ev-taxi-api',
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
