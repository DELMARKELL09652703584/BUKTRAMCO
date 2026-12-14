import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Shared Vite configuration builder for each isolated BUKTRAMCO localhost surface.
 * Uses distinct cacheDir and outDir per surface so dev servers can run concurrently
 * without Vite command-lock collisions while proxying API/WS to localhost:4000.
 */
export function createViteSurfaceConfig({ surface, port, outDir, cacheName }) {
  return defineConfig({
    root: 'frontend',
    cacheDir: `../node_modules/${cacheName}`,
    plugins: [react(), tailwindcss()],
    define: {
      __APP_SURFACE__: JSON.stringify(surface),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'frontend/src'),
      },
    },
    server: {
      port,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://localhost:4000',
          changeOrigin: true,
        },
        '/ws': {
          target: 'ws://localhost:4000',
          ws: true,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: `../${outDir}`,
      emptyOutDir: true,
    },
  });
}
