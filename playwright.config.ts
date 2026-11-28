import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 4173);
const outDir = process.env.E2E_OUT_DIR ?? '.builds/e2e';
const bugSpec = process.env.E2E_BUG_SPEC;

export default defineConfig({
  testDir: 'e2e',
  testIgnore: bugSpec ? new RegExp(`bugs/(?!${bugSpec}\\.spec)`) : /bugs\//,
  fullyParallel: true,
  reporter: 'list',
  timeout: 30_000,
  // The shop answers in 150 to 400 ms and the laptop sometimes stalls, so web-first waits get 10 s.
  expect: { timeout: 10_000 },
  globalTimeout: Number(process.env.E2E_GLOBAL_TIMEOUT ?? 600_000),
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build:e2e && npx vite preview --outDir ${outDir} --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { BUGS: process.env.BUGS ?? 'none', OUT_DIR: outDir, E2E_HOOKS: '1' },
  },
});
