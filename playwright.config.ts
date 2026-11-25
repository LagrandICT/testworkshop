import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  testIgnore: process.env.E2E_BUG_SPEC ? new RegExp(`bugs/(?!${process.env.E2E_BUG_SPEC}\.spec)`) : /bugs\//,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build:e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { BUGS: process.env.BUGS ?? 'none', OUT_DIR: 'dist-e2e' },
  },
});
