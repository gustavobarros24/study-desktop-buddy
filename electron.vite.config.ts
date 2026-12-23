import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import type { Plugin } from 'vite';

const fromRoot = (path: string): string => resolve(import.meta.dirname, path);
const outDir = process.env['BUILD_DIR'] ?? 'out';

const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: buddy-asset:",
  "font-src 'self'",
].join('; ');

const securityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
      injectTo: 'head-prepend',
    },
  ],
};

const shared = { '@shared': fromRoot('shared') };

export default defineConfig({
  main: {
    resolve: { alias: shared },
    build: {
      outDir: `${outDir}/main`,
      rollupOptions: { input: { main: fromRoot('backend/src/main.ts') } },
    },
  },
  preload: {
    resolve: { alias: shared },
    build: {
      outDir: `${outDir}/preload`,
      isolatedEntries: true,
      externalizeDeps: false,
      rollupOptions: {
        input: {
          buddy: fromRoot('backend/src/preload/buddy.ts'),
          menu: fromRoot('backend/src/preload/menu.ts'),
        },
        output: { format: 'cjs', entryFileNames: '[name].cjs' },
      },
    },
  },
  renderer: {
    root: fromRoot('frontend'),
    resolve: { alias: { ...shared, '@': fromRoot('frontend/src') } },
    plugins: [react(), tailwindcss(), securityPolicy],
    build: {
      outDir: fromRoot(`${outDir}/renderer`),
      rollupOptions: {
        input: {
          buddy: fromRoot('frontend/buddy.html'),
          menu: fromRoot('frontend/menu.html'),
        },
      },
    },
  },
});
