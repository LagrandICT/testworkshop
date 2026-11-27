import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { defineFor, loadRegistry, resolveActive } from './scripts/flags.ts';

const registry = loadRegistry();
const active = resolveActive(process.env.BUGS ?? 'start', registry);
const buildId = process.env.BUILD_ID ?? randomBytes(3).toString('hex');
const builtAt = new Date().toISOString();
const outDir = process.env.OUT_DIR ?? 'dist';
const throwaway = outDir.replaceAll('\\', '/').startsWith('.builds/');
const buildJson = outDir === 'dist' ? 'out/build.json' : `${throwaway ? '.builds' : 'out'}/build-${basename(outDir)}.json`;

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'build-json',
      closeBundle() {
        mkdirSync(dirname(buildJson), { recursive: true });
        writeFileSync(buildJson, JSON.stringify({ buildId, active, builtAt }, null, 2) + '\n');
      },
    },
  ],
  define: { ...defineFor(active, registry), __BUILD_ID__: JSON.stringify(buildId), __E2E_HOOKS__: JSON.stringify(process.env.E2E_HOOKS === '1') },
  build: {
    outDir,
    sourcemap: false,
    rollupOptions: {
      output: { manualChunks: (id: string) => (id.includes('node_modules') ? 'vendor' : undefined) },
    },
  },
});
