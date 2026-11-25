import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { defineFor, loadRegistry, resolveActive } from './scripts/flags.ts';

const registry = loadRegistry();
const active = resolveActive(process.env.BUGS ?? 'start', registry);
const buildId = process.env.BUILD_ID ?? randomBytes(3).toString('hex');
const builtAt = new Date().toISOString();

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'build-json',
      closeBundle() {
        mkdirSync('out', { recursive: true });
        writeFileSync('out/build.json', JSON.stringify({ buildId, active, builtAt }, null, 2) + '\n');
      },
    },
  ],
  define: { ...defineFor(active, registry), __BUILD_ID__: JSON.stringify(buildId) },
  build: {
    outDir: process.env.OUT_DIR ?? 'dist',
    sourcemap: false,
    rollupOptions: {
      output: { manualChunks: (id: string) => (id.includes('node_modules') ? 'vendor' : undefined) },
    },
  },
});
