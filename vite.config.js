import { createViteSurfaceConfig } from './vite.shared.js';

export default createViteSurfaceConfig({
  surface: 'admin',
  port: 5173,
  outDir: 'dist',
  cacheName: '.vite-admin',
});
