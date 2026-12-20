import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: '/abseitsfalle/',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Abseitsfalle',
        short_name: 'Abseitsfalle',
        description: 'Fußball-Quiz-Partyspiele für ein Handy zum Rumreichen',
        lang: 'de',
        start_url: '/abseitsfalle/',
        scope: '/abseitsfalle/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b2620',
        theme_color: '#0b2620',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/data/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'abseitsfalle-data' }
          }
        ]
      }
    })
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 }
});
