import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { platformAuthNavigation } from './src/utils/pageAddress.ts';
import { createHash } from 'node:crypto';
import { PRACTICE_TOPICS } from './src/data/practiceTaskBank.ts';
import { literatureTopicData } from './src/data/practiceLiteratureSource.ts';

export default defineConfig(({ mode }) => {
  const siteBase = mode === 'native' ? '/' : '/app/';
  const topicAssets = PRACTICE_TOPICS.map(topic => [topic.id, JSON.stringify(literatureTopicData(topic.id))] as const);
  const bankRevision = createHash('sha256').update(topicAssets.map(([, data]) => data).join('')).digest('hex').slice(0, 12);
  const bankFiles = Object.fromEntries(topicAssets.map(([id, data]) => [`practice-bank/${bankRevision}/${id}.json`, data]));
  return {
    base: siteBase,
    define: { __PHYZIX_BANK_REVISION__: JSON.stringify(bankRevision) },
    build: { outDir: 'dist/client' },
    plugins: [
      {
        name: 'native-offline-html',
        apply: 'build',
        transformIndexHtml(html) {
          return mode === 'native' ? html.replace(/^\s*<link [^>]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]+>\r?\n/gm, '\n') : html;
        },
      },
      {
        name: 'practice-bank-by-topic',
        generateBundle() {
          for (const [fileName, source] of Object.entries(bankFiles)) this.emitFile({ type: 'asset', fileName, source });
        },
        configureServer(server) {
          server.middlewares.use((request, response, next) => {
            const data = Object.hasOwn(bankFiles, request.url?.slice(1) ?? '') ? bankFiles[request.url!.slice(1)] : undefined;
            if (!data) return next();
            response.setHeader('content-type', 'application/json; charset=utf-8');
            response.end(data);
          });
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        disable: mode === 'native',
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['phyzix-touch.png', 'phyzix-192.png'],
        manifest: {
          id: siteBase,
          name: 'PHYZIX',
          short_name: 'PHYZIX',
          description: 'Интерактивный практикум и теория по физике для 7–11 классов: случайные наборы задач, формулы, лаборатории и тренинги.',
          theme_color: '#0f172a',
          background_color: '#0f172a',
          display: 'standalone',
          start_url: siteBase,
          scope: siteBase,
          icons: [
            {
              src: siteBase + 'phyzix-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: siteBase + 'phyzix-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: siteBase + 'phyzix-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: false,
          clientsClaim: false,
          navigateFallbackDenylist: [platformAuthNavigation, /^\/api(?:\/|\?|$)/],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: ({ sameOrigin, url }) => sameOrigin && /\/practice-bank\/[a-f0-9]{12}\/[a-z0-9-]+\.json$/.test(url.pathname),
              handler: 'CacheFirst',
              options: { cacheName: 'phyzix-practice-topics', expiration: { maxEntries: 40 }, cacheableResponse: { statuses: [200] } },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
