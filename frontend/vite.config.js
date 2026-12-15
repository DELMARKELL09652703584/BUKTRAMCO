import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const SURFACES = {
  admin: {
    port: 5173,
    outDir: 'dist',
    cacheName: '.vite-admin',
    appName: 'BUKTRAMCO Admin Portal',
    shortName: 'BUKTRAMCO Admin',
    iconPrefix: 'passenger',
    description: 'BUKTRAMCO EV Taxi cooperative fleet, drivers, and operations management portal.',
  },
  mobile: {
    port: 5174,
    outDir: 'dist-mobile',
    cacheName: '.vite-mobile',
    appName: 'BUKTRAMCO EV Taxi',
    shortName: 'BUKTRAMCO',
    iconPrefix: 'passenger',
    description: 'BUKTRAMCO EV Taxi mobile app for passengers and cooperative drivers across Valencia City and Malaybalay City.',
  },
  'super-admin': {
    port: 5175,
    outDir: 'dist-super-admin',
    cacheName: '.vite-super-admin',
    appName: 'BUKTRAMCO Super Admin',
    shortName: 'Super Admin',
    iconPrefix: 'passenger',
    description: 'BUKTRAMCO platform administration, RBAC users, financial audit, and system settings.',
  },
  dispatch: {
    port: 5176,
    outDir: 'dist-dispatch',
    cacheName: '.vite-dispatch',
    appName: 'BUKTRAMCO Dispatch',
    shortName: 'Dispatch',
    iconPrefix: 'driver',
    description: 'Live EV fleet map, booking queue, range guard, and automated dispatch coordination.',
  },
};

function buildManifestJson(meta) {
  return JSON.stringify({
    name: meta.appName,
    short_name: meta.shortName,
    description: meta.description,
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f4f7f6',
    theme_color: '#184a3a',
    icons: [
      {
        src: `/icons/${meta.iconPrefix}-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any maskable',
      },
      {
        src: `/icons/${meta.iconPrefix}-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ],
  }, null, 2);
}

function buktramcoPwaPlugin(meta, outDirPath, buildVersion) {
  const manifestBody = buildManifestJson(meta);
  return {
    name: 'buktramco-pwa-surface',
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.end(manifestBody);
      });
    },
    transformIndexHtml(html) {
      const titled = html.replace(/<title>.*?<\/title>/, `<title>${meta.appName}</title>`);
      const pwaTags = [
        '    <link rel="manifest" href="/manifest.webmanifest" />',
        `    <link rel="apple-touch-icon" sizes="180x180" href="/icons/${meta.iconPrefix}-180.png" />`,
        `    <meta name="buktramco-build" content="${buildVersion}" />`,
        '    <meta name="theme-color" content="#184a3a" />',
        '    <meta name="mobile-web-app-capable" content="yes" />',
        '    <meta name="apple-mobile-web-app-capable" content="yes" />',
        '    <meta name="apple-mobile-web-app-status-bar-style" content="default" />',
        `    <meta name="apple-mobile-web-app-title" content="${meta.shortName}" />`,
      ].join('\n');
      return titled.replace('  </head>', `${pwaTags}\n  </head>`);
    },
    writeBundle() {
      fs.mkdirSync(outDirPath, { recursive: true });
      fs.writeFileSync(path.join(outDirPath, 'manifest.webmanifest'), manifestBody, 'utf8');
      const swPath = path.join(outDirPath, 'sw.js');
      if (fs.existsSync(swPath)) {
        const swContent = fs.readFileSync(swPath, 'utf8').replaceAll('__BUILD_ID__', buildVersion);
        fs.writeFileSync(swPath, swContent, 'utf8');
      }
    },
  };
}

/**
 * Unified Vite config supporting all isolated surfaces via `--mode`:
 * admin (:5173), mobile (:5174), super-admin (:5175), dispatch (:5176).
 */
export default defineConfig(({ mode }) => {
  const surface = SURFACES[mode] ? mode : 'admin';
  const meta = SURFACES[surface];
  const outDirPath = path.join(repoRoot, meta.outDir);
  const buildVersion = (process.env.RENDER_GIT_COMMIT || '').slice(0, 7)
    || new Date().toISOString().replace(/\D/g, '').slice(0, 12);

  return {
    root: __dirname,
    cacheDir: path.join(repoRoot, 'node_modules', meta.cacheName),
    plugins: [react(), tailwindcss(), buktramcoPwaPlugin(meta, outDirPath, buildVersion)],
    define: {
      __APP_SURFACE__: JSON.stringify(surface),
      __APP_BUILD_ID__: JSON.stringify(buildVersion),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: meta.port,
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
      outDir: outDirPath,
      emptyOutDir: true,
    },
  };
});
