/// <reference types="vitest/config" />
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveIsolatedCacheDir(): string {
  const argv = process.argv;
  let tag = '';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' && argv[i + 1]) {
      tag = `p${argv[i + 1]}`;
      break;
    }
    if (arg.startsWith('--port=')) {
      tag = `p${arg.slice('--port='.length)}`;
      break;
    }
    if (arg === '--outDir' && argv[i + 1]) {
      tag = argv[i + 1].replace(/[^a-zA-Z0-9_-]/g, '_');
    } else if (arg.startsWith('--outDir=')) {
      tag = arg.slice('--outDir='.length).replace(/[^a-zA-Z0-9_-]/g, '_');
    }
  }
  return tag ? `node_modules/.vite-${tag}` : 'node_modules/.vite';
}

export default defineConfig({
  cacheDir: resolveIsolatedCacheDir(),
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192.svg', 'icons/icon-512.svg'],
      manifest: {
        name: '舞韵 · 成人中国舞',
        short_name: '舞韵',
        description: '参照北京舞蹈学院教学体系的成人中国舞自学与 AI 陪练应用',
        theme_color: '#F7F3EB',
        background_color: '#F7F3EB',
        display: 'standalone',
        lang: 'zh-CN',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/models/**', '**/mediapipe/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
