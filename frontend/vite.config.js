import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const SURFACES = {
  admin: { port: 5173, outDir: 'dist', cacheName: '.vite-admin' },
  mobile: { port: 5174, outDir: 'dist-mobile', cacheName: '.vite-mobile' },
  'super-admin': { port: 5175, outDir: 'dist-super-admin', cacheName: '.vite-super-admin' },
  dispatch: { port: 5176, outDir: 'dist-dispatch', cacheName: '.vite-dispatch' },
};

/**
 * Unified Vite config supporting all isolated localhost surfaces via `--mode`:
 * default/admin (:5173), mobile (:5174), super-admin (:5175), dispatch (:5176).
 */
export default defineConfig(({ mode }) => {
  const surface = SURFACES[mode] ? mode : 'admin';
  const { port, outDir, cacheName } = SURFACES[surface];

  return {
    root: __dirname,
    cacheDir: path.join(repoRoot, 'node_modules', cacheName),
    plugins: [react(), tailwindcss()],
    define: {
      __APP_SURFACE__: JSON.stringify(surface),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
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
      outDir: path.join(repoRoot, outDir),
      emptyOutDir: true,
    },
  };
});
