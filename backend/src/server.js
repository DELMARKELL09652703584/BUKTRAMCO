import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { getStorageMode } from './services/store.js';
import { initWebSocketHub } from './services/wsHub.js';

const app = createApp();
const server = http.createServer(app);
initWebSocketHub(server);

server.listen(env.port, () => {
  console.log(`[BUKTRAMCO API] REST & WebSocket (/ws) running on http://localhost:${env.port} (${getStorageMode()} persistence)`);
});
