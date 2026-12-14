import { Router } from 'express';
import { cacheStats } from '../services/cacheService.js';
import { getStorageMode } from '../services/store.js';
import { getWebSocketStats } from '../services/wsHub.js';

const router = Router();
const startedAt = Date.now();

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'buktramco-ev-taxi-api',
    storageMode: getStorageMode(),
    postgisReady: true,
    ws: getWebSocketStats(),
    cache: cacheStats(),
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  });
});

export default router;
