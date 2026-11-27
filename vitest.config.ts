import { defineConfig } from 'vitest/config';
import { defineFor, loadRegistry, resolveActive } from './scripts/flags.ts';

const registry = loadRegistry();
const active = resolveActive(process.env.BUGS ?? 'none', registry);

export default defineConfig({
  define: { ...defineFor(active, registry), __BUILD_ID__: JSON.stringify('test'), __E2E_HOOKS__: JSON.stringify(false) },
  test: {
    // Default is node; files needing DOM or storage opt in with // @vitest-environment jsdom
    environment: 'node',
    setupFiles: ['test/setup-msw.ts'],
    include: ['scripts/**/*.test.ts', 'test/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
  },
});
