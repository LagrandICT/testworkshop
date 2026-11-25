import { defineConfig } from 'vitest/config';
import { defineFor, loadRegistry, resolveActive } from './scripts/flags.ts';

const registry = loadRegistry();
const active = resolveActive(process.env.BUGS ?? 'none', registry);

export default defineConfig({
  define: { ...defineFor(active, registry), __BUILD_ID__: JSON.stringify('test') },
  test: {
    // Default is node; files needing DOM or storage opt in with // @vitest-environment jsdom
    environment: 'node',
    include: ['scripts/**/*.test.ts', 'test/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
  },
});
