import { createViteSurfaceConfig } from './vite.shared.js';

export default createViteSurfaceConfig({
  surface: 'super-admin',
  port: 5175,
  outDir: 'dist-super-admin',
  cacheName: '.vite-super-admin',
});
