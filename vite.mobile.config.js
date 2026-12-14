import { createViteSurfaceConfig } from './vite.shared.js';

export default createViteSurfaceConfig({
  surface: 'mobile',
  port: 5174,
  outDir: 'dist-mobile',
  cacheName: '.vite-mobile',
});
