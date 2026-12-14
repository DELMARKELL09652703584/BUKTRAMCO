import { createViteSurfaceConfig } from './vite.shared.js';

export default createViteSurfaceConfig({
  surface: 'dispatch',
  port: 5176,
  outDir: 'dist-dispatch',
  cacheName: '.vite-dispatch',
});
