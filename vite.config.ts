import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import exercises from './src/data/exercises.json';

// Illustrations for the exercises in your own routines are precached so they show offline
// from the first visit. All other library images are cached the first time you open them.
const mine = [...new Set(exercises.filter((e: { mine?: boolean }) => e.mine).map((e: { img: string }) => e.img))];

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        globIgnores: ['exercises/**'],
        additionalManifestEntries: mine.flatMap((s) => [1, 2, 3].map((k) => ({ url: `/exercises/${s}/frame-${k}.svg`, revision: '1' }))),
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/exercises\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/exercises/'),
            handler: 'CacheFirst',
            options: { cacheName: 'exercise-art', expiration: { maxEntries: 1000 } },
          },
        ],
      },
      manifest: {
        name: 'Gym Log',
        short_name: 'Gym Log',
        description: 'Simple offline gym tracker',
        theme_color: '#14161a',
        background_color: '#14161a',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
